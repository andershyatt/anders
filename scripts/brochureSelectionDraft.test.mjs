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
  'Thank you for sending over your selections! I\'ve reviewed everything and I\'m sending your proposal over separately via Google Docs for e-signature.'
const LOCK_IN =
  'Once the contract is signed and the first payment is in, your date is officially locked in. If there\'s anything you\'d like to discuss, just let me know.'
const CLOSING = 'I look forward to hearing from you!'
const CONTRACT_URL = 'https://docs.google.com/document/d/abc123/edit?usp=sharing&ouid=1'

function loadDraftApi(gmail, mailApp) {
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
    MailApp: mailApp || {},
    GmailApp: gmail || {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadDraftApi()

function draftBodies(body, coupleNames) {
  return {
    text: api.brochureSelectionDraftBody_(body, coupleNames),
    html: api.brochureSelectionDraftHtmlBody_(body, coupleNames),
  }
}

function expectedText(greeting) {
  return [
    greeting,
    '',
    INTRO,
    '',
    LOCK_IN,
    '',
    CONSULT_TEXT,
    '',
    CLOSING,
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

function expectedHtml(greeting) {
  return [
    greeting,
    '',
    INTRO,
    '',
    LOCK_IN,
    '',
    CONSULT_HTML,
    '',
    CLOSING,
    '',
    'Best,',
    'Anders',
  ].join('<br>') + '<br><br>' + api.CLIENT_EMAIL_SIGNATURE_HTML
}

function assertNoContractLink(text, html) {
  assert.equal(text.includes(CONTRACT_URL), false)
  assert.equal(html.includes(CONTRACT_URL), false)
  assert.equal(text.includes('[INSERT CONTRACT LINK]'), false)
  assert.equal(html.includes('[INSERT CONTRACT LINK]'), false)
  assert.equal(text.includes('docs.google.com'), false)
  assert.equal(html.includes('docs.google.com'), false)
  assert.equal(/Wedding Contract|Party Contract|Corporate Event Contract/.test(html), false)
}

test('draft wording matches Anders\'s Google Docs eSignature email', () => {
  const { text, html } = draftBodies(
    { eventType: 'Wedding', packagePrice: 4000, estimateTotal: 4000, retainer: 1000 },
    'Al Hyatt & Kat Lee',
  )

  assert.equal(text, expectedText('Hi Al & Kat,'))
  assert.equal(html, expectedHtml('Hi Al &amp; Kat,'))
  assert.equal(text.includes('Package:'), false)
  assert.equal(text.includes('Add-on:'), false)
  assert.equal(text.includes('Estimated total:'), false)
  assertNoContractLink(text, html)
})

test('unnamed drafts greet the couple without a contract title or link', () => {
  const unnamed = draftBodies({}, '')
  const chris = draftBodies({ eventType: 'Wedding' }, 'Chris')

  assert.equal(unnamed.text, expectedText('Hi there,'))
  assert.equal(unnamed.html, expectedHtml('Hi there,'))
  assert.equal(chris.text, expectedText('Hi Chris,'))
  assert.equal(chris.html, expectedHtml('Hi Chris,'))
  assertNoContractLink(unnamed.text, unnamed.html)
  assertNoContractLink(chris.text, chris.html)
})

test('HTML escapes names that contain markup characters', () => {
  const { html } = draftBodies({ eventType: 'Wedding' }, 'Al <script> & Kat')

  assert.match(html, /Hi Al &amp; Kat,/)
  assert.equal(html.includes('<script>'), false)
  assert.equal(html.includes('Package:'), false)
  assertNoContractLink('', html)
})

test('consultation call is a hyperlink in HTML and a raw URL in plain text', () => {
  const { text, html } = draftBodies({ eventType: 'Wedding' }, 'Al & Kat')

  assert.equal(text.includes(CONSULT_TEXT), true)
  assert.equal(html.includes(CONSULT_HTML), true)
  assert.equal(html.includes(CONSULT_TEXT), false)
  assert.equal(text.includes('\u2014'), false)
  assert.equal(html.includes('\u2014'), false)
  assert.match(html, /<a href="https:\/\/calendar\.app\.google\/BjbJd19PsrgPRLuj7">schedule a consultation call here<\/a>/)
  assert.match(text, /I look forward to hearing from you!\n\nBest,\nAnders\n\n--\nANDERS HYATT MUSIC\n\(c\) 215-407-8454\nandershyattmusic.com$/)
  assert.match(html, /I look forward to hearing from you!<br><br>Best,<br>Anders<br><br><div dir="ltr">/)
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
  const body = draftApi.brochureSelectionDraftBody_({ eventType: 'Wedding' }, 'Al & Kat')
  const html = draftApi.brochureSelectionDraftHtmlBody_({ eventType: 'Wedding' }, 'Al & Kat')
  const result = draftApi.createBrochureSelectionReplyDraft_('al@example.com', 'Your contract', body, html)

  assert.equal(result.created, true)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].body, body)
  assert.equal(calls[0].options.htmlBody, html)
  assert.equal(calls[0].body, expectedText('Hi Al & Kat,'))
  assert.equal(calls[0].options.htmlBody, expectedHtml('Hi Al &amp; Kat,'))
  assert.match(calls[0].options.htmlBody, /schedule a consultation call here/)
  assertNoContractLink(calls[0].body, calls[0].options.htmlBody)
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
            getSubject: () => 'Music for your wedding on 6/12/27',
            getPlainBody: () => 'Hi Al & Kat,\n\nThank you for contacting me about music for your wedding.',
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
  coupleApi.createBrochureSelectionReplyDraft_('al@example.com', 'Your contract', 'plain', '<p>html</p>', { names: 'Al Hyatt & Kat Lee' })
  assert.equal(replyCalls.length, 1)
  assert.equal(replyCalls[0].body, 'plain')
  assert.equal(replyCalls[0].options.htmlBody, '<p>html</p>')

  const andersApi = loadDraftApi({
    search() {
      return [threadWith('Anders <anders@andershyattmusic.com>')]
    },
  })
  andersApi.createBrochureSelectionReplyDraft_('al@example.com', 'Your contract', 'plain', '<p>html</p>', { names: 'Al Hyatt & Kat Lee' })
  assert.equal(replyAllCalls.length, 1)
  assert.equal(replyAllCalls[0].body, 'plain')
  assert.equal(replyAllCalls[0].options.htmlBody, '<p>html</p>')
})

test('brochure selection replies stay unsent Gmail drafts', () => {
  const start = source.indexOf('function createBrochureSelectionReplyDraft_')
  const end = source.indexOf('AHM contract autofill')
  assert.equal(start > -1, true)
  assert.equal(end > start, true)
  const brochureDraftSource = source.slice(start, end)
  assert.equal(brochureDraftSource.includes('GmailApp.sendEmail'), false)
  assert.equal(brochureDraftSource.includes('GmailApp.createDraft'), true)
})

test('brochure submit emails Anders, drafts the reply, and sends nothing to the couple', () => {
  const mailCalls = []
  const draftCalls = []
  const pipelineCalls = []
  const draft = {
    getMessage() {
      return { getId: () => 'draft-submit' }
    },
  }
  const workApi = loadDraftApi(
    {
      search() {
        return []
      },
      createDraft(email, subject, body, options) {
        draftCalls.push({ email, subject, body, options })
        return draft
      },
    },
    {
      sendEmail(message) {
        mailCalls.push(message)
      },
    },
  )
  workApi.generateContractDraft_ = () => ({
    ok: true,
    url: CONTRACT_URL,
    template: 'Live & DJ - AHM contract (clean)',
    folderName: 'Al & Kat',
    photoBoothSection: 'kept',
    stillToFill: [],
  })
  workApi.applyBrochurePipeline_ = (body) => {
    pipelineCalls.push(body)
  }

  const result = workApi.runBrochureSelectionWork_({
    email: 'al@example.com',
    coupleNames: 'Al Hyatt & Kat Lee',
    eventDate: '2027-06-12',
    venue: 'The Example Barn',
    packageName: 'Live & DJ',
    packagePrice: 4000,
    estimateTotal: 4000,
    retainer: 1000,
    token: 'couple-token',
  })

  assert.equal(result.ok, true)
  assert.equal(mailCalls.length, 1)
  assert.equal(mailCalls[0].to, workApi.NOTIFY_EMAIL)
  assert.equal(mailCalls[0].replyTo, 'al@example.com')
  assert.equal(mailCalls.some((message) => message.to === 'al@example.com'), false)
  assert.equal(String(mailCalls[0].subject).includes('Thanks for your selections'), false)
  assert.equal(mailCalls[0].body.includes(CONTRACT_URL), true)
  assert.equal(mailCalls[0].body.includes('Open draft:'), true)
  assert.equal(draftCalls.length, 1)
  assert.equal(draftCalls[0].email, 'al@example.com')
  assert.equal(draftCalls[0].body, expectedText('Hi Al & Kat,'))
  assert.equal(draftCalls[0].options.htmlBody, expectedHtml('Hi Al &amp; Kat,'))
  assertNoContractLink(draftCalls[0].body, draftCalls[0].options.htmlBody)
  assert.equal(pipelineCalls.length, 1)
  assert.equal(pipelineCalls[0].token, 'couple-token')
})

// Regression: Dec 28, 2026. A brochure submitted with no prior inquiry (Jack Prine &
// Sally Vine, email anders.hyatt@gmail.com) had its reply draft threaded onto the
// newest thread sent to that address, a Workout Tracker email.
function fakeThread(messages, calls) {
  return {
    getMessages() {
      return messages.map((m) => ({
        isDraft: () => m.draft === true,
        getFrom: () => m.from || '',
        getTo: () => m.to || '',
        getCc: () => m.cc || '',
        getSubject: () => m.subject || '',
        getPlainBody: () => m.body || '',
      }))
    },
    createDraftReply(body, options) {
      calls.reply.push({ body, options })
      return fakeDraft
    },
    createDraftReplyAll(body, options) {
      calls.replyAll.push({ body, options })
      return fakeDraft
    },
  }
}
const fakeDraft = { getMessage: () => ({ getId: () => 'draft-x' }) }

function threadingHarness(threads) {
  const calls = { reply: [], replyAll: [], standalone: [] }
  const api = loadDraftApi({
    search() {
      return threads(calls)
    },
    createDraft(email, subject, body, options) {
      calls.standalone.push({ email, subject, body, options })
      return fakeDraft
    },
  })
  return { api, calls }
}

const workoutThread = {
  from: 'Anders Hyatt <anders@andershyattmusic.com>',
  to: 'anders.hyatt@gmail.com',
  subject: "Today's workout: Day 1 – Legs and push",
  body: 'Good morning! Today is Day 1: Legs and push.\n\nNew Workout Tracker app: https://workout-tracker-22ef.apps.grok.bot',
}
const gusInquiryThread = {
  from: 'Anders Hyatt <anders@andershyattmusic.com>',
  to: 'Anders Hyatt <anders.hyatt@gmail.com>',
  subject: 'Music for your wedding on 3/4/27',
  body: 'Hi Gus & Kay,\n\nThank you for contacting me about music for your wedding and congratulations on your engagement!',
}

test('brochure draft with no inquiry thread is standalone, not threaded onto an unrelated email to the same address', () => {
  const { api, calls } = threadingHarness((c) => [fakeThread([workoutThread], c), fakeThread([gusInquiryThread], c)])
  const result = api.createBrochureSelectionReplyDraft_(
    'anders.hyatt@gmail.com',
    'Your contract for Wednesday, February 3rd, 2027',
    'Hi Jack & Sally,',
    '<p>Hi Jack &amp; Sally,</p>',
    { names: 'Jack Prine & Sally Vine' },
  )
  assert.equal(result.created, true)
  assert.equal(result.threaded, false)
  assert.equal(calls.reply.length, 0)
  assert.equal(calls.replyAll.length, 0)
  assert.equal(calls.standalone.length, 1)
  assert.equal(calls.standalone[0].email, 'anders.hyatt@gmail.com')
  assert.equal(calls.standalone[0].subject, 'Your contract for Wednesday, February 3rd, 2027')
})

test('a misplaced earlier draft on an unrelated thread does not make that thread count as the couple thread', () => {
  const misplaced = { draft: true, from: 'anders@andershyattmusic.com', to: 'anders@andershyattmusic.com', subject: "Re: Today's workout: Day 1 – Legs and push", body: 'Hi Jack & Sally,\n\nThank you for sending over your selections!' }
  const { api, calls } = threadingHarness((c) => [fakeThread([workoutThread, misplaced], c)])
  const result = api.createBrochureSelectionReplyDraft_('anders.hyatt@gmail.com', 'Your contract', 'plain', '<p>html</p>', { names: 'Jack Prine & Sally Vine' })
  assert.equal(result.threaded, false)
  assert.equal(calls.standalone.length, 1)
})

test('brochure draft threads onto this couple\'s own inquiry thread even when a newer unrelated email exists', () => {
  const jackInquiry = { from: 'Anders Hyatt <anders@andershyattmusic.com>', to: 'anders.hyatt@gmail.com', subject: 'Music for your wedding on 2/3/27', body: 'Hi Jack & Sally,\n\nThank you for contacting me about music for your wedding.' }
  const { api, calls } = threadingHarness((c) => [fakeThread([workoutThread], c), fakeThread([jackInquiry], c), fakeThread([gusInquiryThread], c)])
  const result = api.createBrochureSelectionReplyDraft_('anders.hyatt@gmail.com', 'Your contract', 'plain', '<p>html</p>', { names: 'Jack Prine & Sally Vine' })
  assert.equal(result.threaded, true)
  assert.equal(calls.replyAll.length, 1)
  assert.equal(calls.standalone.length, 0)
})

test('brochure draft threads onto a thread carrying this couple\'s brochure token', () => {
  const tokenThread = { from: 'Anders Hyatt <anders@andershyattmusic.com>', to: 'sam@example.com', subject: 'Following up', body: "Sure thing! Here's your brochure:\nhttps://andershyattmusic.com/brochure/?c=sam-lee-0812" }
  const { api, calls } = threadingHarness((c) => [fakeThread([tokenThread], c)])
  const result = api.createBrochureSelectionReplyDraft_('sam@example.com', 'Your contract', 'plain', '<p>html</p>', { token: 'sam-lee-0812', names: 'Sam Lee & Jo Ray' })
  assert.equal(result.threaded, true)
  assert.equal(calls.standalone.length, 0)
})

test('brochure draft is addressed To the couple even when Anders sent the last message', () => {
  const updates = []
  const draft = {
    getMessage() {
      return {
        getId: () => 'draft-to',
        getSubject: () => 'Re: Music for your wedding on 6/12/27',
        getTo: () => 'Anders <anders@andershyattmusic.com>',
        getCc: () => 'Al <al@example.com>',
      }
    },
    update(to, subject, body, options) {
      updates.push({ to, subject, body, options })
      return this
    },
  }
  const thread = {
    getMessages() {
      return [{
        isDraft: () => false,
        getFrom: () => 'Anders <anders@andershyattmusic.com>',
        getTo: () => 'al@example.com, kat@example.com',
        getCc: () => '',
        getSubject: () => 'Music for your wedding on 6/12/27',
        getPlainBody: () => 'Hi Al & Kat,\n\nThank you for contacting me about music for your wedding.',
      }]
    },
    createDraftReply() { return draft },
    createDraftReplyAll() { return draft },
  }
  const api = loadDraftApi({
    search() { return [thread] },
    createDraft() { return draft },
  })
  api.findCouple_ = () => null
  const result = api.createBrochureSelectionReplyDraft_(
    'al@example.com, kat@example.com',
    'Your contract',
    'plain',
    '<p>html</p>',
    { names: 'Al Hyatt & Kat Lee' },
  )
  assert.equal(result.threaded, true)
  assert.equal(updates.length, 1)
  assert.equal(updates[0].to, 'al@example.com, kat@example.com')
  assert.equal(String(updates[0].to).includes('anders@andershyattmusic.com'), false)
  assert.equal(String((updates[0].options && updates[0].options.cc) || '').includes('anders@'), false)
})

test('brochure draft without couple hints does not thread onto an arbitrary thread', () => {
  const { api, calls } = threadingHarness((c) => [fakeThread([gusInquiryThread], c)])
  const result = api.createBrochureSelectionReplyDraft_('anders.hyatt@gmail.com', 'Your contract', 'plain', '<p>html</p>')
  assert.equal(result.threaded, false)
  assert.equal(calls.standalone.length, 1)
})
