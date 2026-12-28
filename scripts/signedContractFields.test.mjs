import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

const SIGNED_SUBJECT =
  'eSigned Document Ready: "DRAFT Contract – Al Green & Kat Preen (2027-03-03) - 12/26/26, 3:55 PM"'
const PAY_SUBJECT = 'Next step to finalize your booking: First payment'
const TEMP_DOC_ID = 'temp-signed-contract-doc'

const TEAM = {
  andersFull: 'Anders Hyatt (guitar, vocals, DJ, emcee)',
  andersLive: 'Anders Hyatt (guitar, vocals)',
  andersDj: 'Anders Hyatt (DJ, emcee)',
  benFull: 'Ben Rogers (violin, vocals, DJ)',
  benLive: 'Ben Rogers (violin, vocals)',
  angella: 'Angella Irwin (percussion, vocals)',
  booth: 'Photo booth attendant',
}

function bytesFrom(value) {
  if (Array.isArray(value)) return value.slice()
  if (value && typeof value.getBytes === 'function') return value.getBytes()
  return Array.from(Buffer.from(String(value == null ? '' : value), 'utf8'))
}

function loadApi(overrides = {}) {
  const context = {
    Utilities: {
      formatDate() {
        return '2027-06-12'
      },
      newBlob(data) {
        const bytes = bytesFrom(data)
        return {
          getBytes() {
            return bytes
          },
          getDataAsString() {
            return Buffer.from(bytes).toString('utf8')
          },
        }
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: overrides.SpreadsheetApp || { flush() {} },
    DriveApp: overrides.DriveApp || {},
    DocumentApp: overrides.DocumentApp || {},
    MailApp: {},
    GmailApp: overrides.GmailApp || {},
    PropertiesService: overrides.PropertiesService || {
      getScriptProperties() {
        return {
          getProperty() {
            return ''
          },
          setProperty() {},
        }
      },
    },
    UrlFetchApp: overrides.UrlFetchApp || {},
    LockService: overrides.LockService || {
      getScriptLock() {
        return {
          tryLock() {
            return true
          },
          releaseLock() {},
        }
      },
    },
    ScriptApp: overrides.ScriptApp || {
      getOAuthToken() {
        return 'oauth-token'
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

function partyBlock({ layout = 'single', clientPhone = '610-555-0199' } = {}) {
  const clientPhoneLine = clientPhone ? `Phone: ${clientPhone}` : 'Phone:'
  if (layout === 'two') {
    return [
      'VENDOR ("Vendor")                         CLIENT ("Client")',
      'Anders Hyatt                              Al Green & Kat Preen',
      'Anders Hyatt Music                        123 Market Street',
      'Phone: 215-407-8454                       ' + clientPhoneLine,
      'Email: anders@andershyattmusic.com        Email: al@example.com',
    ].join('\n')
  }
  return [
    'VENDOR ("Vendor")',
    'Anders Hyatt',
    'Anders Hyatt Music',
    'Phone: 215-407-8454',
    'Email: anders@andershyattmusic.com',
    '',
    'CLIENT ("Client")',
    'Al Green & Kat Preen',
    '123 Market Street',
    clientPhoneLine,
    'Email: al@example.com',
  ].join('\n')
}

function contractText({
  packageHeader,
  liveLine = '',
  extraServices = [],
  timing,
  performanceLine,
  booth = false,
  boothHours = 4,
  boothStart = '6:00 PM',
  boothEnd = '10:00 PM',
  layout = 'single',
  clientPhone = '610-555-0199',
  boothOnly = false,
} = {}) {
  const services = extraServices.slice()
  if (booth && !boothOnly) {
    services.push(
      `${boothHours}-Hour Photo Booth`,
      `Photo booth fun for your guests from ${boothStart} to ${boothEnd}, with an onsite attendant included.`,
    )
  }
  const lines = [
    'Wedding Music Proposal',
    packageHeader,
    liveLine,
    ...services,
    timing ? `Timing  ${timing}` : '',
    '',
    'PERFORMANCE AGREEMENT',
    partyBlock({ layout, clientPhone }),
    '',
    performanceLine || '',
    booth && !boothOnly ? `OPTIONAL ADD-ON: PHOTO BOOTH` : '',
    booth && !boothOnly ? `Photo Booth ${boothStart} – ${boothEnd}` : '',
    boothOnly ? `Service Time: ${boothStart} – ${boothEnd}` : '',
    boothOnly ? `Photo Booth ${boothStart} – ${boothEnd}` : '',
    '',
    'ARTIST SIGNATURE',
    'CLIENT SIGNATURE',
  ]
  return lines.filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== '')).join('\n')
}

const FULL_TRIO_BOOTH = contractText({
  packageHeader: 'Full Wedding Package — Trio (Guitar, Violin & Percussion)',
  liveLine: 'Live Trio Music\nAnders sings lead and plays guitar, Ben adds violin and backup vocals, and Angella adds light percussion and vocals, mostly harmonies with a few leads.',
  extraServices: ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'],
  timing: 'Music 4:00 PM – 10:00 PM  ·  Photo Booth 6:00 PM – 10:00 PM',
  performanceLine: 'Performance Time: 4:00 PM – 10:00 PM',
  booth: true,
})

const FULL_TRIO_BOOTH_TWO_COL = contractText({
  packageHeader: 'Full Wedding Package — Trio (Guitar, Violin & Percussion)',
  liveLine: 'Live Trio Music\nAnders sings lead and plays guitar, Ben adds violin and backup vocals, and Angella adds light percussion and vocals, mostly harmonies with a few leads.',
  extraServices: ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'],
  timing: 'Music 4:00 PM – 10:00 PM  ·  Photo Booth 6:00 PM – 10:00 PM',
  performanceLine: 'Performance Time: 4:00 PM – 10:00 PM',
  booth: true,
  layout: 'two',
})

function assertFields(actual, expected) {
  assert.equal(actual.team, expected.team)
  assert.equal(actual.startTime, expected.startTime)
  assert.equal(actual.lengthOfService, expected.lengthOfService)
  assert.equal(actual.clientPhone, expected.clientPhone)
  assert.equal(actual.photoBoothStart, expected.photoBoothStart)
  assert.equal(actual.photoBoothEnd, expected.photoBoothEnd)
}

const TRIO_BOOTH_FIELDS = {
  team: [TEAM.andersFull, TEAM.benFull, TEAM.angella, TEAM.booth].join('\n'),
  startTime: '4:00 PM',
  lengthOfService: '6 hours',
  clientPhone: '610-555-0199',
  photoBoothStart: '6:00 PM',
  photoBoothEnd: '10:00 PM',
}

test('parses Full Wedding Trio + Photo Booth from single-column signed contract text', () => {
  const api = loadApi()
  assertFields(api.parseSignedContractFields_(FULL_TRIO_BOOTH), TRIO_BOOTH_FIELDS)
})

test('parses Full Wedding Trio + Photo Booth from two-column signed contract text', () => {
  const api = loadApi()
  assertFields(api.parseSignedContractFields_(FULL_TRIO_BOOTH_TWO_COL), TRIO_BOOTH_FIELDS)
})

test('parses Full Wedding Solo, Violin Duo, and Percussion Duo teams', () => {
  const api = loadApi()
  const solo = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Solo Guitar & Vocals',
    liveLine: 'Live Solo Music\nAnders on vocals and guitar.',
    extraServices: ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'],
    performanceLine: 'starting at 4:00 PM and ending at 10:00 PM',
  }))
  assert.equal(solo.team, TEAM.andersFull)
  assert.equal(solo.startTime, '4:00 PM')
  assert.equal(solo.lengthOfService, '6 hours')
  assert.equal(solo.photoBoothStart, '')

  const ben = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Guitar & Violin Duo',
    liveLine: 'Live Duo Music\nAnders sings lead and plays guitar, and Ben adds violin and backup vocals.',
    extraServices: ['DJ & Emcee Services'],
    timing: 'Music 5:00 PM – 11:00 PM',
  }))
  assert.equal(ben.team, [TEAM.andersFull, TEAM.benFull].join('\n'))
  assert.equal(ben.startTime, '5:00 PM')
  assert.equal(ben.lengthOfService, '6 hours')

  const angella = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Guitar & Percussion Duo',
    liveLine: 'Live Duo Music\nAnders sings lead and plays guitar, and Angella adds light percussion and vocals, mostly harmonies with a few leads.',
    extraServices: ['DJ & Emcee Services'],
    performanceLine: 'Service Time: 4:00 PM – 10:00 PM',
    booth: true,
  }))
  assert.equal(angella.team, [TEAM.andersFull, TEAM.angella, TEAM.booth].join('\n'))
  assert.equal(angella.photoBoothStart, '6:00 PM')
  assert.equal(angella.photoBoothEnd, '10:00 PM')
})

test('parses Live Music Only solo, duo, and trio teams without DJ roles', () => {
  const api = loadApi()
  const solo = api.parseSignedContractFields_(contractText({
    packageHeader: 'Live Music Only — Ceremony & Cocktail Hour',
    liveLine: 'Live Solo Music\nAnders on vocals and guitar.',
    extraServices: ['Sound System'],
    performanceLine: 'Performance Time: 3:00 PM – 5:00 PM',
  }))
  assert.equal(solo.team, TEAM.andersLive)
  assert.equal(solo.startTime, '3:00 PM')
  assert.equal(solo.lengthOfService, '2 hours')

  const duoBen = api.parseSignedContractFields_(contractText({
    packageHeader: 'Live Music Only — Ceremony & Cocktail Hour',
    liveLine: 'Live Duo Music\nGuitar & Violin Duo. Anders and Ben.',
    extraServices: ['Sound System'],
    performanceLine: 'Performance Time: 3:00 PM – 5:00 PM',
  }))
  assert.equal(duoBen.team, [TEAM.andersLive, TEAM.benLive].join('\n'))

  const duoAngella = api.parseSignedContractFields_(contractText({
    packageHeader: 'Live Music Only — Ceremony & Cocktail Hour',
    liveLine: 'Live Duo Music\nGuitar & Percussion Duo. Anders and Angella Irwin.',
    extraServices: ['Sound System'],
    performanceLine: 'Performance Time: 3:00 PM – 5:00 PM',
  }))
  assert.equal(duoAngella.team, [TEAM.andersLive, TEAM.angella].join('\n'))

  const trio = api.parseSignedContractFields_(contractText({
    packageHeader: 'Live Music Only — Ceremony & Cocktail Hour',
    liveLine: 'Live Trio Music\nAnders, Ben Rogers, and Angella Irwin.',
    extraServices: ['Sound System'],
    performanceLine: 'Performance Time: 3:00 PM – 5:00 PM',
    booth: true,
  }))
  assert.equal(trio.team, [TEAM.andersLive, TEAM.benLive, TEAM.angella, TEAM.booth].join('\n'))
  assert.equal(trio.photoBoothStart, '6:00 PM')
})

test('parses DJ Only with and without Photo Booth, and Photo Booth Only', () => {
  const api = loadApi()
  const dj = api.parseSignedContractFields_(contractText({
    packageHeader: 'DJ Only — DJ & Emcee',
    extraServices: ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'],
    performanceLine: 'Performance Time: 6:00 PM – 11:00 PM',
  }))
  assert.equal(dj.team, TEAM.andersDj)
  assert.equal(dj.startTime, '6:00 PM')
  assert.equal(dj.lengthOfService, '5 hours')
  assert.equal(dj.photoBoothStart, '')

  const djBooth = api.parseSignedContractFields_(contractText({
    packageHeader: 'DJ Only — DJ & Emcee',
    extraServices: ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'],
    performanceLine: 'Performance Time: 6:00 PM – 11:00 PM',
    booth: true,
    boothStart: '7:00 PM',
    boothEnd: '11:00 PM',
  }))
  assert.equal(djBooth.team, [TEAM.andersDj, TEAM.booth].join('\n'))
  assert.equal(djBooth.photoBoothStart, '7:00 PM')
  assert.equal(djBooth.photoBoothEnd, '11:00 PM')

  const boothOnly = api.parseSignedContractFields_(contractText({
    packageHeader: 'Photo Booth Only',
    extraServices: ['Photo Booth Attendant', 'Prints & Digital Sharing'],
    booth: true,
    boothOnly: true,
    boothStart: '6:00 PM',
    boothEnd: '10:00 PM',
    timing: 'Photo Booth 6:00 PM – 10:00 PM',
  }))
  assert.equal(boothOnly.team, TEAM.booth)
  assert.equal(boothOnly.startTime, '6:00 PM')
  assert.equal(boothOnly.lengthOfService, '4 hours')
  assert.equal(boothOnly.photoBoothStart, '6:00 PM')
  assert.equal(boothOnly.photoBoothEnd, '10:00 PM')
})

test('does not copy the vendor phone when the client left phone blank', () => {
  const api = loadApi()
  const single = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Solo Guitar & Vocals',
    liveLine: 'Live Solo Music',
    extraServices: ['DJ & Emcee Services'],
    performanceLine: 'Performance Time: 4:00 PM – 10:00 PM',
    clientPhone: '',
  }))
  assert.equal(single.clientPhone, '')

  const two = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Solo Guitar & Vocals',
    liveLine: 'Live Solo Music',
    extraServices: ['DJ & Emcee Services'],
    performanceLine: 'Performance Time: 4:00 PM – 10:00 PM',
    layout: 'two',
    clientPhone: '',
  }))
  assert.equal(two.clientPhone, '')
})

test('keeps a client phone that matches the vendor number when it is in the CLIENT section', () => {
  const api = loadApi()
  const single = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Solo Guitar & Vocals',
    liveLine: 'Live Solo Music',
    extraServices: ['DJ & Emcee Services'],
    performanceLine: 'Performance Time: 4:00 PM – 10:00 PM',
    clientPhone: '215-407-8454',
  }))
  assert.equal(single.clientPhone, '215-407-8454')

  const two = api.parseSignedContractFields_(contractText({
    packageHeader: 'Full Wedding Package — Solo Guitar & Vocals',
    liveLine: 'Live Solo Music',
    extraServices: ['DJ & Emcee Services'],
    performanceLine: 'Performance Time: 4:00 PM – 10:00 PM',
    layout: 'two',
    clientPhone: '(215) 407-8454',
  }))
  assert.equal(two.clientPhone, '(215) 407-8454')
})

test('overnight service wraparound is counted as a positive length', () => {
  const api = loadApi()
  const parsed = api.parseSignedContractFields_(contractText({
    packageHeader: 'DJ Only — DJ & Emcee',
    extraServices: ['DJ & Emcee Services'],
    performanceLine: 'Performance Time: 8:00 PM – 1:00 AM',
  }))
  assert.equal(parsed.startTime, '8:00 PM')
  assert.equal(parsed.lengthOfService, '5 hours')
})

test('blank Couples cells are filled and existing values are preserved', () => {
  const api = loadApi()
  const headers = [
    'Team',
    'Start Time',
    'Length of Service',
    'Client phone',
    'Photo booth start',
    'Photo booth end',
  ]
  const values = ['Manual team', '', '5 hours', '', '7:00 PM', '']
  const writes = []
  const sheet = {
    getLastColumn() {
      return headers.length
    },
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          if (row === 1) return [headers.slice(col - 1, col - 1 + numCols)]
          return [values.slice(col - 1, col - 1 + numCols)]
        },
        getDisplayValues() {
          return this.getValues().map((line) => line.map((cell) => String(cell == null ? '' : cell)))
        },
        setValue(value) {
          writes.push({ header: headers[col - 1], value })
          if (row === 2) values[col - 1] = value
        },
      }
    },
  }

  const written = api.applySignedContractBlankFields_(sheet, 2, {
    team: [TEAM.andersFull, TEAM.booth].join('\n'),
    startTime: '4:00 PM',
    lengthOfService: '6 hours',
    clientPhone: '610-555-0199',
    photoBoothStart: '6:00 PM',
    photoBoothEnd: '10:00 PM',
  })
  assert.equal(written.join(','), 'Start Time,Client phone,Photo booth end')
  assert.equal(values[0], 'Manual team')
  assert.equal(values[1], '4:00 PM')
  assert.equal(values[2], '5 hours')
  assert.equal(values[3], '610-555-0199')
  assert.equal(values[4], '7:00 PM')
  assert.equal(values[5], '10:00 PM')
})

function memoryProps(initial = {}) {
  const props = { ...initial }
  return {
    props,
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return Object.prototype.hasOwnProperty.call(props, key) ? props[key] : ''
          },
          setProperty(key, value) {
            props[key] = String(value)
          },
        }
      },
    },
  }
}

function mockCoupleSheet(initial = {}) {
  const headers = [
    'Token',
    'Couple Names',
    'Event Date',
    'Booking status',
    'Stage date',
    'Contract link',
    'Booking tasks',
    'Client email',
    'Retainer',
    'Team',
    'Start Time',
    'Length of Service',
    'Client phone',
    'Photo booth start',
    'Photo booth end',
  ]
  const values = headers.map((header) => {
    if (header in initial) return initial[header]
    if (header === 'Token') return 'couple-token'
    if (header === 'Couple Names') return 'Al Green & Kat Preen'
    if (header === 'Event Date') return '2027-03-03'
    if (header === 'Booking status') return 'Contract sent'
    if (header === 'Stage date') return '2026-12-01'
    if (header === 'Client email') return 'al@example.com'
    if (header === 'Retainer') return '1000'
    return ''
  })
  const sheet = {
    getLastColumn() {
      return headers.length
    },
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          if (row === 1) return [headers.slice(col - 1, col - 1 + numCols)]
          return [values.slice(col - 1, col - 1 + numCols)]
        },
        getDisplayValues() {
          return this.getValues().map((line) => line.map((cell) => String(cell == null ? '' : cell)))
        },
        setValue(value) {
          if (row === 2) values[col - 1] = value
        },
        setNumberFormat() {},
      }
    },
  }
  return {
    sheet,
    headers,
    values,
    get(name) {
      return values[headers.indexOf(name)]
    },
  }
}

function signedPdfBlob() {
  return {
    getName: () => 'signed.pdf',
    getContentType: () => 'application/pdf',
    getBytes: () => [37, 80, 68, 70],
    setName() {},
  }
}

function signedContractMessage() {
  return {
    isDraft: () => false,
    getId: () => 'esign-msg-1',
    getFrom: () => 'Google eSignature <esignature-noreply@google.com>',
    getSubject: () => SIGNED_SUBJECT,
    getAttachments() {
      return [signedPdfBlob()]
    },
  }
}

function loadSyncApi({
  pdfText = FULL_TRIO_BOOTH,
  convertError = null,
  coupleInitial = {},
} = {}) {
  const store = memoryProps()
  const sendCalls = []
  const fetchCalls = []
  const trashed = []
  const couple = mockCoupleSheet(coupleInitial)
  const syncApi = loadApi({
    PropertiesService: store.PropertiesService,
    GmailApp: {
      search() {
        return [{ getMessages: () => [signedContractMessage()] }]
      },
      sendEmail(recipient, subject, body, options) {
        sendCalls.push({ recipient, subject, body, options })
      },
    },
    UrlFetchApp: {
      fetch(url, options) {
        fetchCalls.push({ url, options })
        if (convertError) throw convertError
        return {
          getResponseCode() {
            return 200
          },
          getContentText() {
            return JSON.stringify({ id: TEMP_DOC_ID })
          },
        }
      },
    },
    DocumentApp: {
      openById(id) {
        assert.equal(id, TEMP_DOC_ID)
        return {
          getBody() {
            return {
              getText() {
                return pdfText
              },
            }
          },
        }
      },
    },
    DriveApp: {
      getFileById(id) {
        return {
          setTrashed(value) {
            trashed.push({ id, value })
          },
        }
      },
    },
  })
  syncApi.findCoupleByNameAndDate_ = () => ({
    sheet: couple.sheet,
    row: 2,
    names: 'Al Green & Kat Preen',
    date: '2027-03-03',
  })
  syncApi.saveSignedContractPdf_ = () => 'https://drive.google.com/file/d/signed/view'
  syncApi.advanceCoupleToContractSent_ = () => true
  return { syncApi, sendCalls, fetchCalls, trashed, couple, store }
}

test('syncSignedContracts_ converts the signed PDF, fills blank Couples fields, and trashes the temp doc', () => {
  const run = loadSyncApi()
  const result = run.syncApi.syncSignedContracts_()
  assert.equal(result.saved, 1)
  assert.equal(run.fetchCalls.length, 1)
  assert.equal(
    run.fetchCalls[0].url,
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
  )
  assert.equal(run.fetchCalls[0].options.method, 'post')
  assert.match(run.fetchCalls[0].options.contentType, /multipart\/related/)
  assert.equal(run.fetchCalls[0].options.headers.Authorization, 'Bearer oauth-token')
  const payloadText = Buffer.from(run.fetchCalls[0].options.payload).toString('utf8')
  assert.equal(payloadText.includes('application/vnd.google-apps.document'), true)
  assert.deepEqual(run.trashed, [{ id: TEMP_DOC_ID, value: true }])
  assert.equal(run.couple.get('Team'), [TEAM.andersFull, TEAM.benFull, TEAM.angella, TEAM.booth].join('\n'))
  assert.equal(run.couple.get('Start Time'), '4:00 PM')
  assert.equal(run.couple.get('Length of Service'), '6 hours')
  assert.equal(run.couple.get('Client phone'), '610-555-0199')
  assert.equal(run.couple.get('Photo booth start'), '6:00 PM')
  assert.equal(run.couple.get('Photo booth end'), '10:00 PM')
  assert.equal(run.couple.get('Contract link'), 'https://drive.google.com/file/d/signed/view')
  assert.equal(run.sendCalls.length, 1)
  assert.equal(run.sendCalls[0].subject, PAY_SUBJECT)
})

test('syncSignedContracts_ still marks the contract signed when PDF extraction fails', () => {
  const run = loadSyncApi({ convertError: new Error('Drive conversion failed') })
  const result = run.syncApi.syncSignedContracts_()
  assert.equal(result.saved, 1)
  assert.equal(result.errors, 0)
  assert.equal(run.couple.get('Contract link'), 'https://drive.google.com/file/d/signed/view')
  assert.equal(run.couple.get('Team'), '')
  assert.equal(run.sendCalls.length, 1)
  assert.match(run.store.props.PROCESSED_ESIGN_MSG_IDS, /esign-msg-1/)
})

test('syncSignedContracts_ does not overwrite Couples cells that already have values', () => {
  const run = loadSyncApi({
    coupleInitial: {
      Team: 'Keep this team',
      'Start Time': '5:30 PM',
      'Length of Service': '4 hours',
      'Client phone': '999-000-1111',
      'Photo booth start': '8:00 PM',
      'Photo booth end': '11:00 PM',
    },
  })
  run.syncApi.syncSignedContracts_()
  assert.equal(run.couple.get('Team'), 'Keep this team')
  assert.equal(run.couple.get('Start Time'), '5:30 PM')
  assert.equal(run.couple.get('Length of Service'), '4 hours')
  assert.equal(run.couple.get('Client phone'), '999-000-1111')
  assert.equal(run.couple.get('Photo booth start'), '8:00 PM')
  assert.equal(run.couple.get('Photo booth end'), '11:00 PM')
})

test('source converts signed PDFs through Drive and isolates extraction failures', () => {
  assert.equal(source.includes('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id'), true)
  assert.equal(source.includes("mimeType: 'application/vnd.google-apps.document'"), true)
  assert.equal(source.includes('DocumentApp.openById(tempId).getBody().getText()'), true)
  assert.equal(source.includes('DriveApp.getFileById(tempId).setTrashed(true)'), true)
  const saveAt = source.indexOf('var pdfUrl = saveSignedContractPdf_(couple, pdf, parsed);')
  const extractAt = source.indexOf('fillCoupleFieldsFromSignedContract_(couple, pdf);', saveAt)
  const catchAt = source.indexOf('could not extract Couples fields from signed PDF', extractAt)
  const linkAt = source.indexOf("putCoupleField_(couple.sheet, couple.row, 'Contract link', pdfUrl);", saveAt)
  assert.equal(saveAt > -1, true)
  assert.equal(extractAt > saveAt, true)
  assert.equal(catchAt > extractAt, true)
  assert.equal(linkAt > catchAt, true)
})
