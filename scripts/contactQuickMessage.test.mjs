import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const ANDERS = 'anders@andershyattmusic.com'

function loadQuickMessageApi(overrides = {}) {
  const mail = []
  const drafts = []
  const gmailSends = []
  const sheetOpens = []
  const context = {
    Utilities: {
      formatDate() {
        return '2026-12-29'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {
      flush() {},
      openById(id) {
        sheetOpens.push(id)
        throw new Error('contactQuickMessage must not open spreadsheets')
      },
      getActiveSpreadsheet() {
        sheetOpens.push('active')
        throw new Error('contactQuickMessage must not open spreadsheets')
      },
    },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {
      sendEmail(payload) {
        if (overrides.mailError) throw overrides.mailError
        mail.push(payload)
      },
    },
    GmailApp: {
      sendEmail(to, subject, body, options) {
        gmailSends.push({ to, subject, body, options })
      },
      createDraft(to, subject, body, options) {
        drafts.push({ to, subject, body, options })
        return { getMessage() { return { getId() { return 'draft-1' } } } }
      },
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(text) {
        return {
          text,
          setMimeType() { return this },
          getContent() { return this.text },
        }
      },
    },
    LockService: {
      getScriptLock() {
        return { tryLock() { return true }, releaseLock() {} }
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  context.__mail = mail
  context.__drafts = drafts
  context.__gmailSends = gmailSends
  context.__sheetOpens = sheetOpens
  return context
}

function validBody(overrides = {}) {
  return {
    action: 'contactQuickMessage',
    name: 'Jamie Rivera',
    email: 'jamie@example.com',
    message: 'Do you play private dinners?',
    website: '',
    ...overrides,
  }
}

function parsePost(api, body) {
  const output = api.doPost({ postData: { contents: JSON.stringify(body) } })
  return JSON.parse(output.getContent())
}

test('contactQuickMessage emails only Anders with reply-to and no sheet writes or drafts', () => {
  const api = loadQuickMessageApi()
  const result = api.contactQuickMessage_(validBody())

  assert.equal(result.ok, true)
  assert.equal(result.ignored, undefined)
  assert.equal(api.__mail.length, 1)
  assert.equal(api.__mail[0].to, ANDERS)
  assert.equal(api.__mail[0].subject, 'Quick message from Jamie Rivera')
  assert.equal(api.__mail[0].replyTo, 'jamie@example.com')
  assert.equal(api.__mail[0].htmlBody, undefined)
  assert.match(api.__mail[0].body, /Name: Jamie Rivera/)
  assert.match(api.__mail[0].body, /Email: jamie@example.com/)
  assert.match(api.__mail[0].body, /Do you play private dinners\?/)
  assert.equal(api.__mail[0].to.includes('jamie@example.com'), false)
  assert.equal(api.__drafts.length, 0)
  assert.equal(api.__gmailSends.length, 0)
  assert.equal(api.__sheetOpens.length, 0)
})

test('contactQuickMessage rejects a missing name, invalid email, and empty message', () => {
  const api = loadQuickMessageApi()

  const missingName = api.contactQuickMessage_(validBody({ name: '  ' }))
  assert.equal(missingName.ok, false)
  assert.equal(missingName.error, 'Name is required.')
  const badEmail = api.contactQuickMessage_(validBody({ email: 'not-an-email' }))
  assert.equal(badEmail.ok, false)
  assert.equal(badEmail.error, 'A valid email is required.')
  const emptyEmail = api.contactQuickMessage_(validBody({ email: '' }))
  assert.equal(emptyEmail.ok, false)
  assert.equal(emptyEmail.error, 'A valid email is required.')
  const emptyMessage = api.contactQuickMessage_(validBody({ message: '   ' }))
  assert.equal(emptyMessage.ok, false)
  assert.equal(emptyMessage.error, 'Message is required.')
  assert.equal(api.__mail.length, 0)
  assert.equal(api.__drafts.length, 0)
  assert.equal(api.__sheetOpens.length, 0)
})

test('contactQuickMessage caps the message at 5000 characters', () => {
  const api = loadQuickMessageApi()
  const longMessage = 'A'.repeat(5000) + 'OVERFLOW'
  const result = api.contactQuickMessage_(validBody({ message: longMessage }))

  assert.equal(result.ok, true)
  assert.equal(api.__mail.length, 1)
  assert.equal(api.__mail[0].body.includes('OVERFLOW'), false)
  assert.equal(api.__mail[0].body.includes('A'.repeat(5000)), true)
})

test('contactQuickMessage honeypot submissions are ignored and send nothing', () => {
  const api = loadQuickMessageApi()

  const websiteTrap = api.contactQuickMessage_(validBody({ website: 'https://spam.example' }))
  assert.equal(websiteTrap.ok, true)
  assert.equal(websiteTrap.ignored, true)
  const companyTrap = api.contactQuickMessage_(validBody({ company: 'Bot LLC' }))
  assert.equal(companyTrap.ok, true)
  assert.equal(companyTrap.ignored, true)
  assert.equal(api.__mail.length, 0)
  assert.equal(api.__drafts.length, 0)
  assert.equal(api.__gmailSends.length, 0)
  assert.equal(api.__sheetOpens.length, 0)
})

test('doPost routes contactQuickMessage and returns the form JSON shape', () => {
  const api = loadQuickMessageApi()
  const success = parsePost(api, validBody())
  const failure = parsePost(api, validBody({ email: 'bad' }))
  const ignored = parsePost(api, validBody({ website: 'filled' }))

  assert.deepEqual(success, { ok: true })
  assert.deepEqual(failure, { ok: false, error: 'A valid email is required.' })
  assert.deepEqual(ignored, { ok: true, ignored: true })
  assert.equal(api.__mail.length, 1)
  assert.equal(api.__mail[0].replyTo, 'jamie@example.com')
  assert.equal(api.__sheetOpens.length, 0)
  assert.equal(api.__drafts.length, 0)
})

test('contactQuickMessage reports send failure without writing sheets or emailing the visitor', () => {
  const api = loadQuickMessageApi({ mailError: new Error('mailbox unavailable') })
  const result = api.contactQuickMessage_(validBody())

  assert.equal(result.ok, false)
  assert.equal(result.error, 'send_failed')
  assert.match(String(result.message), /mailbox unavailable/)
  assert.equal(api.__mail.length, 0)
  assert.equal(api.__drafts.length, 0)
  assert.equal(api.__gmailSends.length, 0)
  assert.equal(api.__sheetOpens.length, 0)
})
