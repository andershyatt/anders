import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const SIGNATURE_HTML =
  '<div dir="ltr"><div>--</div><div><b>ANDERS HYATT MUSIC</b></div><div><font size="1">(c) 215-407-8454</font></div><div><font size="1"><a href="https://andershyattmusic.com" target="_blank">Website</a> • <a href="https://www.instagram.com/andershyattmusic/" target="_blank">Instagram</a> • <a href="https://www.youtube.com/@andershyattmusic" target="_blank">YouTube</a></font></div></div>'
const SIGNATURE_TEXT = '--\nANDERS HYATT MUSIC\n(c) 215-407-8454\nandershyattmusic.com'

function loadApi() {
  const mail = []
  const context = {
    Utilities: {
      formatDate() {
        return '2027-06-12'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {},
    DriveApp: {},
    DocumentApp: {},
    MailApp: {
      sendEmail(payload) {
        mail.push(payload)
      },
    },
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  context.__mail = mail
  return context
}

function assertClientSignature(text, html) {
  assert.equal(text.includes('Best,\nAnders'), true)
  assert.equal(text.endsWith(SIGNATURE_TEXT), true)
  assert.equal(html.includes('Best,<br>Anders'), true)
  assert.equal(html.includes(SIGNATURE_HTML), true)
  assert.equal(html.trim().endsWith(SIGNATURE_HTML), true)
}

test('client email signature constants match Anders\'s Gmail signature', () => {
  const api = loadApi()
  assert.equal(api.CLIENT_EMAIL_SIGNATURE_HTML, SIGNATURE_HTML)
  assert.equal(api.CLIENT_EMAIL_SIGNATURE_TEXT, SIGNATURE_TEXT)
  assert.equal(source.includes('GmailApp.getAliases'), false)
})

test('client-facing drafts and the first-payment email include the signature', () => {
  const api = loadApi()
  const payment = api.signedContractPaymentEmailBodies_('Al Green & Kat Preen', 'couple-token', {
    retainer: '2000',
    balance: '3000',
    balanceDue: '2027-02-03',
  })
  assertClientSignature(payment.text, payment.html)
  assert.equal(payment.subject, "You're almost booked! One last step")
  assert.equal(payment.text.includes('Thank you for signing!'), true)

  const retainer = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token')
  assertClientSignature(retainer.text, retainer.html)

  const brochureText = api.brochureSelectionDraftBody_({ eventType: 'Wedding' }, 'Al & Kat')
  const brochureHtml = api.brochureSelectionDraftHtmlBody_({ eventType: 'Wedding' }, 'Al & Kat')
  assertClientSignature(brochureText, brochureHtml)

  const inquiry = api.inquiryDraftBody_(true, 'Wedding', 'Al Hyatt', 'Kat Lee')
  const inquiryHtml = api.inquiryDraftHtmlBody_(true, 'Wedding', 'Al Hyatt', 'Kat Lee')
  assertClientSignature(inquiry, inquiryHtml)

  const decline = api.inquiryDeclineDraftBody_(true, 'Wedding', 'Al Hyatt', 'Kat Lee')
  const declineHtml = api.inquiryDeclineDraftHtmlBody_(true, 'Wedding', 'Al Hyatt', 'Kat Lee')
  assertClientSignature(decline, declineHtml)

  const reminder = api.balanceReminderDraftBodies_(
    {
      names: 'Jordan Hale & Sam Ortiz',
      eventType: 'Wedding',
      gigType: 'Wedding',
      balance: '3500',
      eventDate: '2027-02-11',
      due: '2027-01-11',
      token: 'couple-token',
    },
    '7d',
    '2027-01-04',
  )
  assertClientSignature(reminder.text, reminder.html)
})

test('internal emails to Anders do not include the client signature', () => {
  const api = loadApi()
  api.notifyInquiry_(
    {
      displayNames: 'Al Hyatt & Kat Lee',
      wedding: true,
      partner1: 'Al Hyatt',
      partner2: 'Kat Lee',
      email: 'al@example.com',
      shortDate: 'June 12, 2027',
      eventTypeDisplay: 'Wedding',
      venue: 'HollyHedge Estate',
      guestCount: '120',
      services: 'Live music',
      leadSource: 'Venue referral',
      referredBy: 'Jamie',
      notes: '',
      alreadyBooked: false,
    },
    { created: true, url: 'https://mail.google.com/draft' },
  )
  assert.equal(api.__mail.length, 1)
  assert.equal(String(api.__mail[0].body).includes(SIGNATURE_TEXT), false)
  assert.equal(String(api.__mail[0].htmlBody || '').includes('ANDERS HYATT MUSIC'), false)
  assert.equal(String(api.__mail[0].body).includes('Referred by: Jamie'), true)
})
