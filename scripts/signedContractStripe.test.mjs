import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function loadApi(overrides = {}) {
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
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadApi()

test('parses couple names and ISO event date from eSigned Document Ready subjects', () => {
  const parsed = api.parseEsignedContractSubject_(
    'eSigned Document Ready: "DRAFT Contract – Al Green & Kat Preen (2027-03-03) - 12/26/26, 3:55 PM"',
  )
  assert.equal(parsed.names, 'Al Green & Kat Preen')
  assert.equal(parsed.eventDate, '2027-03-03')

  const hyphen = api.parseEsignedContractSubject_(
    'eSigned Document Ready: "DRAFT Contract - Jordan Hale & Sam Ortiz (2027-06-12) - 1/2/27, 9:00 AM"',
  )
  assert.equal(hyphen.names, 'Jordan Hale & Sam Ortiz')
  assert.equal(hyphen.eventDate, '2027-06-12')
})

test('unparseable e-sign subjects return null', () => {
  assert.equal(api.parseEsignedContractSubject_('Thanks for signing'), null)
  assert.equal(api.parseEsignedContractSubject_('eSigned Document Ready: "Contract without a date"'), null)
})

test('ACH checkout is 1% off and card checkout is the full price, including rounding', () => {
  assert.equal(api.stripeCheckoutCents_(1000, 'card'), 100000)
  assert.equal(api.stripeCheckoutCents_(1000, 'ach'), 99000)
  assert.equal(api.stripeCheckoutCents_(10.1, 'ach'), 1000)
  assert.equal(api.stripeCheckoutCents_(10.01, 'ach'), 991)
  assert.equal(api.stripeCheckoutCents_(10.015, 'card'), 1002)
  assert.equal(api.stripeCheckoutCents_(99.99, 'ach'), 9899)
})

test('only paid Checkout Sessions with a couple token are fulfilled', () => {
  assert.equal(
    api.stripeSessionShouldFulfill_({
      payment_status: 'paid',
      metadata: { token: 'couple-token', kind: 'retainer' },
    }),
    true,
  )
  assert.equal(
    api.stripeSessionShouldFulfill_({
      payment_status: 'unpaid',
      metadata: { token: 'couple-token', kind: 'retainer', method: 'ach' },
    }),
    false,
  )
  assert.equal(
    api.stripeSessionShouldFulfill_({
      payment_status: 'paid',
      metadata: {},
    }),
    false,
  )
})

test('missing Stripe secret returns a clear checkout error', () => {
  const result = api.stripeCheckout_({ token: 'couple-token', kind: 'retainer', method: 'ach' })
  assert.equal(result.ok, false)
  assert.equal(result.error, 'Stripe is not configured yet.')
})

test('Checkout Sessions send allowed_payment_method_types instead of payment_method_types', () => {
  assert.equal(source.includes("'payment_method_types[0]'"), false)
  assert.equal(source.includes("'allowed_payment_method_types[0]'"), true)

  const fetches = []
  const checkoutApi = loadApi({
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return key === 'STRIPE_SECRET_KEY' ? 'sk_test_123' : ''
          },
          setProperty() {},
        }
      },
    },
    UrlFetchApp: {
      fetch(url, options) {
        fetches.push({ url, options })
        return {
          getResponseCode() {
            return 200
          },
          getContentText() {
            return JSON.stringify({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' })
          },
        }
      },
    },
  })
  checkoutApi.coupleCheckoutRecord_ = () => ({
    couple: {},
    fields: {},
    token: 'couple-token',
    names: 'Al Green & Kat Preen',
    email: 'al@example.com',
    retainer: 1000,
    balance: 3000,
    retainerPaid: false,
    balancePaid: false,
  })

  const ach = checkoutApi.stripeCheckout_({ token: 'couple-token', kind: 'retainer', method: 'ach' })
  assert.equal(ach.ok, true)
  assert.equal(fetches.length, 1)
  assert.match(fetches[0].options.payload, /(?:^|&)allowed_payment_method_types%5B0%5D=us_bank_account(?:&|$)/)
  assert.equal(/(?:^|&)payment_method_types%5B0%5D=/.test(fetches[0].options.payload), false)

  const card = checkoutApi.stripeCheckout_({ token: 'couple-token', kind: 'retainer', method: 'card' })
  assert.equal(card.ok, true)
  assert.match(fetches[1].options.payload, /(?:^|&)allowed_payment_method_types%5B0%5D=card(?:&|$)/)
})

function gmailMessage({ from, to, cc = '', subject = 'Wedding inquiry', brochure = false, draft = false }) {
  return {
    isDraft: () => draft,
    getFrom: () => from,
    getTo: () => to,
    getCc: () => cc,
    getSubject: () => subject,
    getPlainBody: () => (brochure ? 'Please fill out https://andershyattmusic.com/brochure/?c=token' : 'Hello'),
    getBody: () => (brochure ? '<p>https://andershyattmusic.com/brochure/?c=token</p>' : '<p>Hello</p>'),
  }
}

function gmailDraft({ to, cc = '', subject }) {
  const state = { to, cc, subject, body: '', htmlBody: '' }
  const draft = {
    updates: [],
    getMessage() {
      return {
        getId: () => 'draft-couple',
        getTo: () => state.to,
        getCc: () => state.cc,
        getSubject: () => state.subject,
      }
    },
    update(recipient, nextSubject, body, options) {
      state.to = recipient
      state.subject = nextSubject
      state.body = body
      state.cc = options && options.cc ? options.cc : ''
      state.htmlBody = options && options.htmlBody ? options.htmlBody : ''
      draft.updates.push({ recipient, subject: nextSubject, body, options })
      return draft
    },
  }
  return draft
}

test('post-signing drafts address the couple when Anders sent the last message', () => {
  const replyCalls = []
  const replyAllCalls = []
  const draft = gmailDraft({
    to: 'Anders <anders@andershyattmusic.com>',
    cc: 'Al <al@example.com>, Planner <planner@example.com>',
    subject: 'Re: Wedding inquiry',
  })
  const thread = {
    getMessages() {
      return [
        gmailMessage({
          from: 'Al <al@example.com>',
          to: 'anders@andershyattmusic.com',
          subject: 'Wedding inquiry',
        }),
        gmailMessage({
          from: 'Anders <anders@andershyattmusic.com>',
          to: 'al@example.com',
          brochure: true,
          subject: 'Wedding inquiry',
        }),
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
  const draftApi = loadApi({
    GmailApp: {
      search() {
        return [thread]
      },
    },
  })

  const bodies = draftApi.signedContractDraftBodies_('Al Green & Kat Preen', 'couple-token')
  const result = draftApi.draftCoupleReply_('al@example.com', bodies)

  assert.equal(result.created, true)
  assert.equal(result.threaded, true)
  assert.equal(replyCalls.length, 0)
  assert.equal(replyAllCalls.length, 1)
  assert.equal(draft.updates.length, 1)
  assert.equal(draft.updates[0].recipient, 'al@example.com')
  assert.equal(draft.updates[0].recipient.includes('anders@andershyattmusic.com'), false)
  assert.equal(draft.updates[0].options.cc, 'Planner <planner@example.com>')
  assert.equal(String(draft.updates[0].options.cc).includes('anders@andershyattmusic.com'), false)
  assert.equal(draft.updates[0].body, bodies.text)
  assert.equal(draft.updates[0].options.htmlBody, bodies.html)
})

test('post-booking drafts prefer the inquiry thread over a newer confirmation thread', () => {
  const confirmationDraft = gmailDraft({
    to: 'Anders <anders@andershyattmusic.com>',
    cc: 'al@example.com',
    subject: 'Payment received',
  })
  const inquiryDraft = gmailDraft({
    to: 'Anders <anders@andershyattmusic.com>',
    cc: 'al@example.com',
    subject: 'Re: Wedding inquiry',
  })
  const confirmationThread = {
    used: false,
    getMessages() {
      return [
        gmailMessage({
          from: 'Anders <anders@andershyattmusic.com>',
          to: 'al@example.com',
          subject: 'Payment received',
        }),
      ]
    },
    createDraftReply() {
      confirmationThread.used = true
      return confirmationDraft
    },
    createDraftReplyAll() {
      confirmationThread.used = true
      return confirmationDraft
    },
  }
  const inquiryThread = {
    used: false,
    getMessages() {
      return [
        gmailMessage({
          from: 'Al <al@example.com>',
          to: 'anders@andershyattmusic.com',
          subject: 'Wedding inquiry',
        }),
        gmailMessage({
          from: 'Anders <anders@andershyattmusic.com>',
          to: 'al@example.com',
          brochure: true,
          subject: 'Wedding inquiry',
        }),
      ]
    },
    createDraftReply() {
      inquiryThread.used = true
      return inquiryDraft
    },
    createDraftReplyAll() {
      inquiryThread.used = true
      return inquiryDraft
    },
  }
  const draftApi = loadApi({
    GmailApp: {
      search() {
        return [confirmationThread, inquiryThread]
      },
    },
  })

  const bodies = draftApi.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token')
  const result = draftApi.draftCoupleReply_('al@example.com', bodies)

  assert.equal(result.created, true)
  assert.equal(confirmationThread.used, false)
  assert.equal(inquiryThread.used, true)
  assert.equal(inquiryDraft.updates[0].recipient, 'al@example.com')
  assert.equal(inquiryDraft.updates[0].options.cc.includes('anders@andershyattmusic.com'), false)
})
