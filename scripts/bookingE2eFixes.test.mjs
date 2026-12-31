import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function memoryProps(initial = {}) {
  const props = { ...initial }
  return {
    props,
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return props[key] == null ? null : String(props[key])
          },
          setProperty(key, value) {
            props[key] = String(value)
          },
          deleteProperty(key) {
            delete props[key]
          },
          getProperties() {
            return { ...props }
          },
        }
      },
    },
  }
}

function loadApi(overrides = {}) {
  const store = overrides.store || memoryProps(overrides.props || {})
  const mail = []
  const triggers = []
  const context = {
    Utilities: {
      formatDate(date, tz, pattern) {
        if (overrides.formatDate) return overrides.formatDate(date, tz, pattern)
        if (pattern === 'yyyy-MM-dd HH:mm') return tz === 'America/New_York' ? '2026-12-30 19:52' : '2026-12-31 00:52'
        if (pattern === 'yyyy-MM-dd') return tz === 'UTC' ? '2026-12-31' : '2026-12-30'
        return '2026-12-30'
      },
      getUuid() {
        return 'uuid-1'
      },
      newBlob(text) {
        return { getBytes() { return Array.from(Buffer.from(String(text || ''), 'utf8')) } }
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: overrides.SpreadsheetApp || { flush() {} },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {
      sendEmail(payload) {
        mail.push(payload)
      },
    },
    GmailApp: overrides.GmailApp || {},
    PropertiesService: store.PropertiesService,
    LockService: {
      getScriptLock() {
        return { tryLock() { return true }, waitLock() {}, releaseLock() {} }
      },
    },
    ScriptApp: {
      getProjectTriggers() {
        return triggers
      },
      deleteTrigger(trigger) {
        const index = triggers.indexOf(trigger)
        if (index >= 0) triggers.splice(index, 1)
      },
      newTrigger(handler) {
        return {
          timeBased() {
            return {
              after() {
                return {
                  create() {
                    const trigger = { getHandlerFunction() { return handler } }
                    triggers.push(trigger)
                    return trigger
                  },
                }
              },
            }
          },
        }
      },
    },
    Session: { getScriptTimeZone() { return 'UTC' } },
    CacheService: {
      getScriptCache() {
        return { get() { return null }, put() {} }
      },
    },
    UrlFetchApp: overrides.UrlFetchApp || {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  context.__mail = mail
  context.__props = store.props
  context.__triggers = triggers
  return context
}

const inquiry = {
  action: 'contactInquiry',
  eventType: 'Wedding',
  partner1FullName: 'Jack Prine',
  partner2FullName: 'Sally Pine',
  email: 'jack@example.com',
  date: '2027-01-11',
  venue: 'HollyHedge Estate',
  venueAddress: '512 E Township Line Rd, New Hope, PA',
  guestCount: '120',
  leadSource: 'Google',
  live: true,
}

test('Created stamps use America/New_York even when the script timezone is UTC', () => {
  const api = loadApi()
  assert.equal(api.coupleCreatedStamp_(), '2026-12-30 19:52')
  assert.equal(source.includes("'Created': new Date()"), false)
  assert.equal(source.includes("'Created': coupleCreatedStamp_()"), true)
})

test('Google maps to the Lead tracking source value and is offered in lead sources', () => {
  const api = loadApi()
  assert.equal(api.mappedLeadSource_('Google'), 'Google')
  assert.equal(api.mappedLeadSource_('google search'), 'Google')
  assert.deepEqual(api.withGoogleLeadSource_(['Internet research', 'Terrain']), ['Internet research', 'Google', 'Terrain'])
})

test('contact inquiry validates, queues, and returns before the slow save', () => {
  const api = loadApi()
  let worked = 0
  api.contactInquiryWork_ = () => {
    worked += 1
    return { ok: true }
  }
  const bad = api.contactInquiry_({ ...inquiry, email: 'nope' })
  assert.equal(bad.ok, false)
  assert.equal(worked, 0)

  const queued = api.contactInquiry_(inquiry)
  assert.equal(queued.ok, true)
  assert.equal(queued.queued, true)
  assert.equal(worked, 0)
  assert.equal(Object.keys(api.__props).some((key) => key.indexOf('CONTACT_QUEUE_') === 0), true)
  assert.equal(api.__triggers.length, 1)

  api.processContactInquiryQueue_()
  assert.equal(worked, 1)
  assert.equal(Object.keys(api.__props).some((key) => key.indexOf('CONTACT_QUEUE_') === 0), false)
})

test('a failed queued inquiry notifies Anders and does not drop the submitted fields', () => {
  const api = loadApi()
  api.contactInquiryWork_ = () => {
    throw new Error('sheet unavailable')
  }
  api.contactInquiry_(inquiry)
  api.processContactInquiryQueue_()
  assert.equal(api.__mail.length, 1)
  assert.equal(api.__mail[0].to, 'anders@andershyattmusic.com')
  assert.match(api.__mail[0].body, /sheet unavailable/)
  assert.match(api.__mail[0].body, /jack@example.com/)
})

test('venue autocomplete prefers the formatted address with a street number', () => {
  const fetches = []
  const api = loadApi({
    UrlFetchApp: {
      fetch(url) {
        fetches.push(url)
        if (String(url).includes('places:autocomplete')) {
          return {
            getResponseCode() { return 200 },
            getContentText() {
              return JSON.stringify({
                suggestions: [{
                  placePrediction: {
                    placeId: 'place-1',
                    structuredFormat: {
                      mainText: { text: 'Glen Mills' },
                      secondaryText: { text: 'Baltimore Pike, Glen Mills, PA' },
                    },
                    text: { text: 'Glen Mills, Baltimore Pike, Glen Mills, PA' },
                  },
                }],
              })
            },
          }
        }
        return {
          getResponseCode() { return 200 },
          getContentText() {
            return JSON.stringify({ formattedAddress: '123 Baltimore Pike, Glen Mills, PA, USA' })
          },
        }
      },
    },
  })
  const matches = api.venueAutocomplete_('Baltimore Pike', 'key')
  assert.equal(matches[0].address.includes('123'), true)
  assert.equal(fetches.some((url) => String(url).includes('/places/place-1')), true)
})

test('first payment email includes the full retainer, one 1% ACH mention, and the balance due date', () => {
  const api = loadApi()
  const bodies = api.signedContractPaymentEmailBodies_('Jack Prine & Sally Pine', 'jack-sally-0111', {
    retainer: 2000,
    balance: 3000,
    balanceDue: 'Upon signing',
  })
  assert.match(bodies.text, /Your retainer is \$2,000, and you can save 1% by paying with bank transfer \(ACH\)\./)
  assert.match(bodies.text, /The remaining balance of \$3,000 is due upon signing\./)
  assert.equal(bodies.text.includes('You can pay by bank transfer, card, or Apple Pay.'), true)
  assert.equal(bodies.text.includes('You can pay by bank transfer (ACH)'), false)
  assert.equal(bodies.html.includes('You can pay by bank transfer, card, or Apple Pay.'), true)
  assert.equal((bodies.text.match(/bank transfer \(ACH\)/g) || []).length, 1)
  assert.equal((bodies.html.match(/bank transfer \(ACH\)/g) || []).length, 1)
  assert.equal(bodies.text.includes('$1,980'), false)
  assert.equal(bodies.html.includes('$1,980'), false)
  assert.equal((bodies.text.match(/1%/g) || []).length, 1)
  assert.equal((bodies.html.match(/1%/g) || []).length, 1)
})

test('retainer payment marks Total fee paid No until the balance is paid', () => {
  assert.equal(source.includes("putCoupleField_(sh, row, 'Total fee paid', 'No')"), true)
  assert.equal(source.includes("if (retainerPaid) putCoupleField_(sh, row, 'Total fee paid', 'Yes')"), true)
})

test('force majeure replacement text is the approved clause', () => {
  const api = loadApi()
  assert.equal(
    api.CONTRACT_FORCE_MAJEURE_TEXT,
    'A Force Majeure event is any event beyond either party\'s reasonable control that makes the event impossible, unsafe, or unlawful to hold, such as acts of God, severe weather, natural disaster, fire, flood, epidemic or pandemic, government order, closure of the venue, war, terrorism, or civil unrest. Payments are non-refundable. However, if the event cannot take place because of a Force Majeure event, all payments made will be credited toward a rescheduled date within 12 months of the original date, subject to availability. If Anders Hyatt Music cannot perform due to serious illness, injury, or emergency, we will provide a qualified replacement musician of comparable skill. If no replacement can be found, all payments will be refunded in full.',
  )
  assert.equal(source.includes('contractReplaceForceMajeure_(body)'), true)
})

function bindBrochureLead(api, { leadError = false } = {}) {
  const leadWrites = []
  const coupleWrites = []
  const logs = []
  api.Logger = { log(message) { logs.push(String(message)) } }
  api.findCouple_ = () => ({
    row: 2,
    token: 'tok-jack',
    names: 'Jack Prine & Sally Pine',
    date: '2027-01-11',
    bookingStatus: 'Brochure sent',
  })
  api.leadRowsByToken_ = () => ({ 'tok-jack': { stage: 'Brochure sent' } })
  api.couplesSheet_ = () => ({
    getRange() {
      return {
        setNumberFormat() {},
        setValue(value) {
          coupleWrites.push(value)
        },
      }
    },
  })
  api.headerRow_ = () => ['Booking status', 'Stage date']
  api.brochurePut_ = (_sh, _headers, _row, name, value) => {
    coupleWrites.push({ name, value })
  }
  api.leadSheet_ = () => {
    if (leadError) throw new Error('lead sheet unavailable')
    return { name: 'Data' }
  }
  api.ensureLeadHeaders_ = () => ['Stage', 'Stage date', 'Pipeline token']
  api.findLeadRow_ = (_sh, _headers, token, names, date) => {
    assert.equal(token, 'tok-jack')
    assert.equal(names, 'Jack Prine & Sally Pine')
    assert.equal(date, '2027-01-11')
    return 4
  }
  api.putLeadCell_ = (_sh, _headers, row, name, value) => {
    leadWrites.push({ row, name, value })
  }
  return { leadWrites, coupleWrites, logs }
}

test('brochure submit updates Lead tracking to Brochure submitted in the same request', () => {
  const api = loadApi()
  const bound = bindBrochureLead(api)
  let queuedWork = 0
  api.runBrochureSelectionWork_ = () => {
    queuedWork += 1
    return { ok: true }
  }

  const result = api.brochureSelection_({
    email: 'jack@example.com',
    token: 'tok-jack',
    coupleNames: 'Jack Prine & Sally Pine',
    eventDate: '2027-01-11',
  })

  assert.equal(result.ok, true)
  assert.equal(result.queued, true)
  assert.equal(queuedWork, 0)
  assert.equal(
    bound.leadWrites.some((write) => write.row === 4 && write.name === 'Stage' && write.value === 'Brochure submitted'),
    true,
  )
  assert.equal(
    bound.coupleWrites.some((write) => write.name === 'Booking status' && write.value === 'Brochure submitted'),
    true,
  )
  assert.equal(source.includes('findLeadRow_(sh, headers, token, names, date)'), true)
  assert.equal(source.includes('markBrochureSubmittedOnLeadTracking_(body)'), true)
})

test('brochure submit still succeeds when the Lead tracking write fails', () => {
  const api = loadApi()
  const bound = bindBrochureLead(api, { leadError: true })
  const result = api.brochureSelection_({
    email: 'jack@example.com',
    token: 'tok-jack',
    coupleNames: 'Jack Prine & Sally Pine',
    eventDate: '2027-01-11',
  })
  assert.equal(result.ok, true)
  assert.equal(result.queued, true)
  assert.equal(bound.logs.some((line) => line.includes('Lead tracking update failed') && line.includes('lead sheet unavailable')), true)
})
