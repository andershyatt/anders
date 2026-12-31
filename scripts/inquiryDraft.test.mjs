import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const REMOVED_SENTENCE =
  'That partner would remain throughout the event to assist me as needed while I DJ.'
const PACKAGE_PARAGRAPH =
  'My standard package for up to 6 hours starts at $4,000. That includes a combination of live music and DJ services, which you can mix up however you\'d like. The live portion includes an acoustic duo of myself and one of my musical partners. In addition to my standard package, I also offer solo and trio packages, as well as an open air photo booth.'

function loadInquiryApi() {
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
    MailApp: {},
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadInquiryApi()

function expectedWeddingInquiry(greeting) {
  return [
    greeting,
    '',
    'Thank you for contacting me about music for your wedding and congratulations on your engagement! I am available on your day and I\'d be happy to help you out.',
    '',
    PACKAGE_PARAGRAPH,
    '',
    'Would you like me to send you a digital brochure with more details?',
    '',
    'Best,',
    'Anders',
    '',
    '--',
    'ANDERS HYATT MUSIC',
    '(c) 215-407-8454',
    'andershyattmusic.com',
  ].join('\n')
}

test('wedding inquiry reply email omits the partner-assist sentence', () => {
  const body = api.inquiryDraftBody_(true, 'Wedding', 'Al Hyatt', 'Kat Lee')

  assert.equal(body, expectedWeddingInquiry('Hi Al & Kat,'))
  assert.equal(body.includes(REMOVED_SENTENCE), false)
  assert.equal(source.includes(REMOVED_SENTENCE), false)
  assert.equal(
    body.includes(
      'The live portion includes an acoustic duo of myself and one of my musical partners. In addition to my standard package, I also offer solo and trio packages, as well as an open air photo booth.',
    ),
    true,
  )
})

test('wedding inquiry reply still greets a single partner cleanly', () => {
  const body = api.inquiryDraftBody_(true, 'Wedding', 'Chris', '')

  assert.equal(body, expectedWeddingInquiry('Hi Chris,'))
  assert.equal(body.includes(REMOVED_SENTENCE), false)
})

test('inquiry reply drafts include an HTML body with the Gmail signature', () => {
  const html = api.inquiryDraftHtmlBody_(true, 'Wedding', 'Al Hyatt', 'Kat Lee')
  assert.match(html, /Best,<br>Anders<br><br><div dir="ltr">/)
  assert.equal(html.includes(api.CLIENT_EMAIL_SIGNATURE_HTML), true)
  assert.equal(html.includes('<script>'), false)
})
