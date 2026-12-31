import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const contact = readFileSync(join(root, 'public/contact-form/index.html'), 'utf8')

function loadApi() {
  const context = {
    Utilities: {
      formatDate() {
        return '2027-06-12'
      },
      getUuid() {
        return 'uuid-1'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: { flush() {} },
    DriveApp: {},
    DocumentApp: {},
    MailApp: { sendEmail() {} },
    GmailApp: {},
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(text) {
        return {
          text,
          setMimeType() {
            return this
          },
          getContent() {
            return this.text
          },
        }
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

test('contact form asks who referred them for client, venue, and vendor referrals', () => {
  assert.equal(contact.includes('Who referred you?'), true)
  assert.equal(contact.includes('Name of the person, venue, or vendor'), true)
  assert.equal(contact.includes('id="referred-by-field"'), true)
  assert.equal(contact.includes('function isReferralLeadSource(value)'), true)
  assert.match(contact, /text\.indexOf\('referral'\) < 0/)
  assert.match(contact, /referredBy: isReferralLeadSource\(val\('heard_about'\)\) \? val\('referred_by'\) : ''/)
  assert.equal(contact.includes('if (!show) input.value = \'\''), true)
})

test('referral lead sources match client, venue, and vendor labels that contain referral', () => {
  const api = loadApi()
  assert.equal(api.isReferralLeadSource_('Client referral'), true)
  assert.equal(api.isReferralLeadSource_('Venue referral'), true)
  assert.equal(api.isReferralLeadSource_('Vendor referral'), true)
  assert.equal(api.isReferralLeadSource_('Past client'), false)
  assert.equal(api.isReferralLeadSource_('Friend or family'), false)
  assert.equal(api.isReferralLeadSource_('Google'), false)
})

test('inquiry notification lists Referred by next to Lead source', () => {
  const api = loadApi()
  const rows = api.inquiryFieldRows_({
    wedding: true,
    partner1: 'Al Hyatt',
    partner2: 'Kat Lee',
    email: 'al@example.com',
    shortDate: 'June 12, 2027',
    venue: 'HollyHedge Estate',
    guestCount: '120',
    services: 'Live music',
    leadSource: 'Venue referral',
    referredBy: 'HollyHedge Estate',
    eventTypeDisplay: 'Wedding',
  })
  const labels = rows.map((row) => row[0])
  const leadAt = labels.indexOf('How did you hear about Anders Hyatt Music?')
  assert.equal(leadAt >= 0, true)
  assert.equal(labels[leadAt + 1], 'Referred by')
  assert.equal(rows[leadAt + 1][1], 'HollyHedge Estate')
})

test('contact intake saves Referred by on the couple and lead rows', () => {
  const api = loadApi()
  let added = null
  const leadWrites = []
  const headers = ['Lead source', 'Referred by', 'Contact name', 'Email', 'Stage']
  api.adminAddCouple_ = (obj) => {
    added = obj
    return {
      getContent() {
        return JSON.stringify({ ok: true, token: 'tok-referral' })
      },
    }
  }
  api.writePrivateNotes_ = () => {}
  api.leadSheet_ = () => ({})
  api.ensureLeadHeaders_ = () => headers
  api.findLeadRow_ = () => 2
  api.putLeadCell_ = (_sh, _headers, _row, name, value) => {
    leadWrites.push({ name, value })
  }
  api.findCouple_ = () => null
  api.findBookedConflict_ = () => ({ booked: false, existingName: '' })
  api.createInquiryReplyDraft_ = () => ({ created: true, url: 'https://mail.google.com/draft' })
  api.notifyInquiry_ = () => true
  api.pushCoupleToCache_ = () => {}

  const saved = api.contactInquiryWork_({
    eventType: 'Wedding',
    partner1FullName: 'Al Hyatt',
    partner2FullName: 'Kat Lee',
    email: 'al@example.com',
    date: '2027-06-12',
    venue: 'HollyHedge Estate',
    guestCount: '120',
    leadSource: 'Venue referral',
    referredBy: 'Jamie at HollyHedge',
    live: true,
  })
  assert.equal(saved.ok, true)
  assert.equal(added.referredBy, 'Jamie at HollyHedge')
  assert.equal(leadWrites.some((write) => write.name === 'Referred by' && write.value === 'Jamie at HollyHedge'), true)

  added = null
  leadWrites.length = 0
  api.contactInquiryWork_({
    eventType: 'Wedding',
    partner1FullName: 'Al Hyatt',
    partner2FullName: 'Kat Lee',
    email: 'al@example.com',
    date: '2027-06-12',
    venue: 'HollyHedge Estate',
    guestCount: '120',
    leadSource: 'Google',
    referredBy: 'Should be ignored',
    live: true,
  })
  assert.equal(added.referredBy, '')
  assert.equal(leadWrites.some((write) => write.name === 'Referred by' && write.value === 'Should be ignored'), false)
})

test('Couples and Lead tracking headers include Referred by', () => {
  assert.equal(source.includes("'Referred by'"), true)
  assert.match(source, /LEAD_NEW_HEADERS = \[[^\]]*'Referred by'/)
})
