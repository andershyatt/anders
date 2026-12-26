import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const CONSULT_URL = 'https://calendar.app.google/BjbJd19PsrgPRLuj7'
const CONSULT_HTML =
  'If you\'d like to chat through any details, either before or after booking, you can <a href="' +
  CONSULT_URL +
  '">schedule a consultation call here</a>.'
const CONSULT_TEXT =
  'If you\'d like to chat through any details, either before or after booking, you can schedule a consultation call here: ' +
  CONSULT_URL
const INTRO =
  'Thank you for sending over your selections! I\'ve reviewed everything and here is a proposal based on your choices:'
const LOCK_IN =
  'Once the contract is signed and the first payment is in, your date is officially locked in. If there\'s anything you\'d like to discuss, just let me know.'
const CLOSING = 'I look forward to hearing from you!'

function loadDraftApi(gmail) {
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
    GmailApp: gmail || {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadDraftApi()

const format = {
  yes: (value) => value === true || value === 'true',
  hoursLabel: () => '',
  withPrice: (label) => label,
  money: () => '',
}

function draftBodies(body, coupleNames, packageName, contractUrl) {
  return {
    text: api.brochureSelectionDraftBody_(body, coupleNames, packageName, contractUrl, format),
    html: api.brochureSelectionDraftHtmlBody_(body, coupleNames, packageName, contractUrl, format),
  }
}

function expectedText(greeting, contractLine) {
  return [
    greeting,
    '',
    INTRO,
    '',
    contractLine,
    '',
    LOCK_IN,
    '',
    CONSULT_TEXT,
    '',
    CLOSING,
    '',
    'Best,',
    'Anders',
  ].join('\n')
}

function expectedHtml(greeting, contractHtml) {
  return [
    greeting,
    '',
    INTRO,
    '',
    contractHtml,
    '',
    LOCK_IN,
    '',
    CONSULT_HTML,
    '',
    CLOSING,
    '',
    'Best,',
    'Anders',
  ].join('<br>')
}

test('draft wording matches Anders\'s edited proposal email', () => {
  const url = 'https://docs.google.com/document/d/abc123/edit?usp=sharing&ouid=1'
  const { text, html } = draftBodies(
    { eventType: 'Wedding', packagePrice: 4000, estimateTotal: 4000, retainer: 1000 },
    'Al Hyatt & Kat Lee',
    'Live & DJ',
    url,
  )

  assert.equal(text, expectedText('Hi Al & Kat,', url))
  assert.equal(
    html,
    expectedHtml(
      'Hi Al &amp; Kat,',
      '<a href="https://docs.google.com/document/d/abc123/edit?usp=sharing&amp;ouid=1">Al &amp; Kat\'s Wedding Contract</a>',
    ),
  )
  assert.equal(text.includes('Package:'), false)
  assert.equal(text.includes('Add-on:'), false)
  assert.equal(text.includes('Estimated total:'), false)
  assert.equal(html.includes(url), false)
  assert.equal(html.includes('<a href="https://docs.google.com/document/d/abc123/edit?usp=sharing&ouid=1">'), false)
})

test('party, corporate, and unnamed drafts get the matching contract title', () => {
  const party = draftBodies({ eventType: 'Party' }, 'Jordan Hale', 'DJ Only', 'https://example.com/party')
  const corporate = draftBodies({ gigType: 'Corporate' }, 'Jordan Hale', 'DJ Only', 'https://example.com/corp')
  const unnamed = draftBodies({}, '', 'DJ Only', 'https://example.com/wedding')
  const chris = draftBodies({ eventType: 'Wedding' }, 'Chris', 'DJ Only', 'https://example.com/chris')

  assert.match(party.html, /<a href="https:\/\/example.com\/party">Jordan's Party Contract<\/a>/)
  assert.match(corporate.html, /<a href="https:\/\/example.com\/corp">Jordan's Corporate Event Contract<\/a>/)
  assert.match(unnamed.html, /<a href="https:\/\/example.com\/wedding">Your Wedding Contract<\/a>/)
  assert.match(chris.html, /<a href="https:\/\/example.com\/chris">Chris's Wedding Contract<\/a>/)
})

test('missing contract URL stays a plain placeholder with no broken anchor', () => {
  const { text, html } = draftBodies({ eventType: 'Wedding' }, 'Al & Kat', 'Live & DJ', '')

  assert.equal(text, expectedText('Hi Al & Kat,', '[INSERT CONTRACT LINK]'))
  assert.equal(html, expectedHtml('Hi Al &amp; Kat,', '[INSERT CONTRACT LINK]'))
  assert.equal(html.includes('<a href="">'), false)
  assert.equal(/<a href="[^"]*">\[INSERT CONTRACT LINK\]<\/a>/.test(html), false)
  assert.equal(html.includes("Al &amp; Kat's Wedding Contract"), false)
})

test('HTML escapes names that contain markup characters', () => {
  const { html } = draftBodies(
    { eventType: 'Wedding' },
    'Al <script> & Kat',
    'Live & DJ',
    'https://example.com/contract?a=1&b=2',
  )

  assert.match(html, /Hi Al &amp; Kat,/)
  assert.equal(html.includes('<script>'), false)
  assert.equal(html.includes('Package:'), false)
  assert.match(html, /<a href="https:\/\/example.com\/contract\?a=1&amp;b=2">Al &amp; Kat's Wedding Contract<\/a>/)
})

test('consultation call is a hyperlink in HTML and a raw URL in plain text', () => {
  const { text, html } = draftBodies(
    { eventType: 'Wedding' },
    'Al & Kat',
    'Live & DJ',
    'https://example.com/contract',
  )

  assert.equal(text.includes(CONSULT_TEXT), true)
  assert.equal(html.includes(CONSULT_HTML), true)
  assert.equal(html.includes(CONSULT_TEXT), false)
  assert.equal(text.includes('\u2014'), false)
  assert.equal(html.includes('\u2014'), false)
  assert.match(html, /<a href="https:\/\/calendar\.app\.google\/BjbJd19PsrgPRLuj7">schedule a consultation call here<\/a>/)
  assert.match(text, /I look forward to hearing from you!\n\nBest,\nAnders$/)
  assert.match(html, /I look forward to hearing from you!<br><br>Best,<br>Anders$/)
})

test('Gmail drafts receive the HTML body alongside the plain-text fallback', () => {
  const calls = []
  const draft = {
    getMessage() {
      return { getId: () => 'draft-1' }
    },
  }
  const gmail = {
    search() {
      return []
    },
    createDraft(email, subject, body, options) {
      calls.push({ email, subject, body, options })
      return draft
    },
  }
  const draftApi = loadDraftApi(gmail)
  const body = draftApi.brochureSelectionDraftBody_({ eventType: 'Wedding' }, 'Al & Kat', 'Live & DJ', 'https://example.com/contract', format)
  const html = draftApi.brochureSelectionDraftHtmlBody_({ eventType: 'Wedding' }, 'Al & Kat', 'Live & DJ', 'https://example.com/contract', format)
  const result = draftApi.createBrochureSelectionReplyDraft_('al@example.com', 'Your contract', body, html)

  assert.equal(result.created, true)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].body, body)
  assert.equal(calls[0].options.htmlBody, html)
  assert.match(calls[0].options.htmlBody, /Al &amp; Kat's Wedding Contract/)
  assert.match(calls[0].options.htmlBody, /schedule a consultation call here/)
})

test('threaded Gmail replies pass htmlBody to createDraftReply and createDraftReplyAll', () => {
  const replyCalls = []
  const replyAllCalls = []
  const draft = {
    getMessage() {
      return { getId: () => 'draft-2' }
    },
  }
  function threadWith(from) {
    return {
      getMessages() {
        return [
          {
            isDraft: () => false,
            getFrom: () => from,
            getTo: () => 'al@example.com',
            getCc: () => '',
          },
        ]
      },
      createDraftReply(body, options) {
        replyCalls.push({ body, options })
        return draft
      },
      createDraftReplyAll(body, options) {
        replyAllCalls.push({ body, options })
        return draft
      },
    }
  }

  const coupleApi = loadDraftApi({
    search() {
      return [threadWith('Al <al@example.com>')]
    },
  })
  coupleApi.createBrochureSelectionReplyDraft_('al@example.com', 'Your contract', 'plain', '<p>html</p>')
  assert.equal(replyCalls.length, 1)
  assert.equal(replyCalls[0].body, 'plain')
  assert.equal(replyCalls[0].options.htmlBody, '<p>html</p>')

  const andersApi = loadDraftApi({
    search() {
      return [threadWith('Anders <anders@andershyattmusic.com>')]
    },
  })
  andersApi.createBrochureSelectionReplyDraft_('al@example.com', 'Your contract', 'plain', '<p>html</p>')
  assert.equal(replyAllCalls.length, 1)
  assert.equal(replyAllCalls[0].body, 'plain')
  assert.equal(replyAllCalls[0].options.htmlBody, '<p>html</p>')
})
