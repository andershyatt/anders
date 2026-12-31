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
    SpreadsheetApp: overrides.SpreadsheetApp || { flush() {} },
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
    ScriptApp: overrides.ScriptApp || {},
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

test('parses couple names and ISO event date from eSignature request subjects', () => {
  const parsed = api.parseEsignedContractSubject_(
    'eSignature request for "DRAFT Contract – Al Green & Kat Preen (2027-03-03) - 12/26/26, 3:55 PM"',
  )
  assert.equal(parsed.names, 'Al Green & Kat Preen')
  assert.equal(parsed.eventDate, '2027-03-03')

  const hyphen = api.parseEsignedContractSubject_(
    'eSignature request for "DRAFT Contract - Jordan Hale & Sam Ortiz (2027-06-12) - 1/2/27, 9:00 AM"',
  )
  assert.equal(hyphen.names, 'Jordan Hale & Sam Ortiz')
  assert.equal(hyphen.eventDate, '2027-06-12')
})

test('pre-contract Pipeline stages advance to Contract sent and later stages stay put', () => {
  for (const stage of ['', 'Inquiry', 'Follow up', 'Brochure sent', 'Brochure submitted']) {
    assert.equal(api.canAdvanceToContractSent_(stage), true, stage || '(empty)')
  }
  for (const stage of ['Contract sent', 'Booked', 'Completed', 'Archive']) {
    assert.equal(api.canAdvanceToContractSent_(stage), false, stage)
  }
})

function mockCoupleSheet(status) {
  const headers = ['Token', 'Couple Names', 'Event Date', 'Booking status', 'Stage date']
  const values = ['', 'Al Green & Kat Preen', '2027-03-03', status, '2026-12-01']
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
          writes.push({ row, col, header: headers[col - 1], value })
          if (row === 2) values[col - 1] = value
        },
        setNumberFormat() {},
      }
    },
  }
  return { sheet, values, writes }
}

test('advanceCoupleToContractSent_ writes Contract sent for pre-contract cards only', () => {
  for (const stage of ['', 'Inquiry', 'Follow up', 'Brochure sent', 'Brochure submitted']) {
    const mock = mockCoupleSheet(stage)
    const advanced = api.advanceCoupleToContractSent_({ sheet: mock.sheet, row: 2 })
    assert.equal(advanced, true, stage || '(empty)')
    assert.equal(mock.values[3], 'Contract sent')
    assert.equal(mock.values[4], '2027-06-12')
  }

  for (const stage of ['Booked', 'Completed', 'Archive']) {
    const mock = mockCoupleSheet(stage)
    const advanced = api.advanceCoupleToContractSent_({ sheet: mock.sheet, row: 2 })
    assert.equal(advanced, false, stage)
    assert.equal(mock.values[3], stage)
    assert.equal(mock.values[4], '2026-12-01')
    assert.equal(mock.writes.length, 0)
  }
})

test('the 5-minute inquiry sync runs sent-contract detection before signed-contract detection', () => {
  const finishAt = source.indexOf('function finishScheduledSync_')
  const triggerAt = source.indexOf('function syncSignedContracts()')
  const sentAt = source.indexOf('result.sentContracts = syncSentContracts_()', finishAt)
  const signedAt = source.indexOf('result.signedContracts = syncSignedContracts_()', finishAt)
  assert.equal(finishAt > -1, true)
  assert.equal(sentAt > finishAt, true)
  assert.equal(signedAt > sentAt, true)
  assert.equal(signedAt < triggerAt, true)
  assert.equal(source.includes('PROCESSED_ESIGN_SENT_MSG_IDS'), true)
  assert.equal(
    source.includes('from:esignature-noreply@google.com subject:"eSignature request for" newer_than:2d'),
    true,
  )
  assert.equal(source.includes("everyMinutes(5)"), true)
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

test('completed ACH Checkout is pending until Stripe marks it paid, then failed sessions clear', () => {
  assert.equal(
    api.stripeSessionPaymentState_({
      status: 'complete',
      payment_status: 'unpaid',
      payment_intent: { status: 'processing' },
      metadata: { token: 'couple-token', kind: 'retainer', method: 'ach' },
    }),
    'pending',
  )
  assert.equal(
    api.stripeSessionPaymentState_({
      status: 'complete',
      payment_status: 'paid',
      payment_intent: { status: 'succeeded' },
      metadata: { token: 'couple-token', kind: 'retainer', method: 'card' },
    }),
    'paid',
  )
  assert.equal(
    api.stripeSessionPaymentState_({
      status: 'complete',
      payment_status: 'unpaid',
      payment_intent: { status: 'requires_payment_method' },
      metadata: { token: 'couple-token', kind: 'retainer', method: 'ach' },
    }),
    'failed',
  )
  assert.equal(
    api.stripeSessionPaymentState_({
      status: 'expired',
      payment_status: 'unpaid',
      metadata: { token: 'couple-token', kind: 'balance', method: 'ach' },
    }),
    'failed',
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
  assert.match(fetches[0].options.payload, /unit_amount%5D=99000/)
  assert.match(fetches[1].options.payload, /unit_amount%5D=100000/)
  assert.match(decodeURIComponent(fetches[0].options.payload), /success_url=https:\/\/andershyattmusic.com\/planner\/\?c=couple-token&payment=success/)
  assert.match(decodeURIComponent(fetches[0].options.payload), /session_id=\{CHECKOUT_SESSION_ID\}/)

  const payAch = checkoutApi.stripeCheckout_({
    token: 'couple-token',
    kind: 'balance',
    method: 'ach',
    return: 'pay',
  })
  assert.equal(payAch.ok, false)
  assert.equal(payAch.error, 'The retainer needs to be paid first.')

  checkoutApi.coupleCheckoutRecord_ = () => ({
    couple: {},
    fields: {},
    token: 'couple-token',
    names: 'Al Green & Kat Preen',
    email: 'al@example.com',
    retainer: 1000,
    balance: 2200,
    retainerPaid: true,
    balancePaid: false,
  })
  const balanceAch = checkoutApi.stripeCheckout_({
    token: 'couple-token',
    kind: 'balance',
    method: 'ach',
    return: 'pay',
  })
  assert.equal(balanceAch.ok, true)
  assert.match(fetches[2].options.payload, /(?:^|&)allowed_payment_method_types%5B0%5D=us_bank_account(?:&|$)/)
  assert.match(fetches[2].options.payload, /unit_amount%5D=217800/)
  assert.match(
    decodeURIComponent(fetches[2].options.payload),
    /success_url=https:\/\/andershyattmusic.com\/pay\/\?c=couple-token&payment=success&kind=balance&method=ach&session_id=\{CHECKOUT_SESSION_ID\}/,
  )
  assert.match(
    decodeURIComponent(fetches[2].options.payload),
    /cancel_url=https:\/\/andershyattmusic.com\/pay\/\?c=couple-token&payment=cancelled/,
  )

  const balanceCard = checkoutApi.stripeCheckout_({
    token: 'couple-token',
    kind: 'balance',
    method: 'card',
    return: 'pay',
  })
  assert.equal(balanceCard.ok, true)
  assert.match(fetches[3].options.payload, /(?:^|&)allowed_payment_method_types%5B0%5D=card(?:&|$)/)
  assert.match(fetches[3].options.payload, /unit_amount%5D=220000/)
})

test('post-signing payment emails link to the payment page instead of the planner', () => {
  const payment = { retainer: '2000', balance: '3000', balanceDue: '2027-02-03' }
  const bodies = api.signedContractPaymentEmailBodies_('Al Green & Kat Preen', 'couple-token', payment)
  const payUrl = 'https://andershyattmusic.com/pay/?c=couple-token'
  assert.equal(bodies.subject, "You're almost booked! One last step")
  assert.equal(api.isSignedContractPaymentSubject_(bodies.subject), true)
  assert.equal(api.isSignedContractPaymentSubject_('Next step to finalize your booking: First payment'), true)
  assert.equal(bodies.text.includes('Hi Al & Kat,'), true)
  assert.equal(
    bodies.text.includes('Thank you for signing! Your date is almost locked in. The last step is your $2,000 retainer.'),
    true,
  )
  assert.equal(bodies.text.includes('Pay your retainer: ' + payUrl), true)
  assert.equal(
    bodies.text.includes(
      'You can save 1% by paying with bank transfer (ACH), or pay by card or Apple Pay. Your remaining balance of $3,000 is due February 3, 2027.',
    ),
    true,
  )
  assert.equal(
    bodies.text.includes("Once your payment comes through, I'll follow up with next steps and a link to your planner."),
    true,
  )
  assert.equal(bodies.text.includes('$1,980'), false)
  assert.equal(bodies.html.includes('$1,980'), false)
  assert.equal((bodies.text.match(/1%/g) || []).length, 1)
  assert.equal((bodies.html.match(/1%/g) || []).length, 1)
  assert.equal(bodies.text.includes('Best,\nAnders'), true)
  assert.equal(bodies.text.includes('--\nANDERS HYATT MUSIC\n(c) 215-407-8454\nandershyattmusic.com'), true)
  assert.equal(bodies.html.includes(api.CLIENT_EMAIL_SIGNATURE_HTML), true)
  assert.equal(bodies.text.includes('/planner/?c='), false)
  assert.equal(bodies.html.includes('Hi Al &amp; Kat,'), true)
  assert.match(bodies.html, /background:#304D33/)
  assert.match(bodies.html, /padding:10px 18px/)
  assert.match(bodies.html, /border-radius:4px/)
  assert.equal(bodies.html.includes('>' + 'Pay your retainer</a>'), true)
  assert.equal(bodies.html.includes('href="' + payUrl + '"'), true)
})

test('first-payment email drops the balance sentence when the balance is zero', () => {
  const bodies = api.signedContractPaymentEmailBodies_('Al Green & Kat Preen', 'couple-token', {
    retainer: '2000',
    balance: '0',
    balanceDue: '2027-02-03',
  })
  assert.equal(bodies.text.includes('remaining balance'), false)
  assert.equal(bodies.html.includes('remaining balance'), false)
  assert.equal(bodies.text.includes('$1,980'), false)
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

test('post-signing payment emails send as a new standalone message', () => {
  const sendCalls = []
  const replyCalls = []
  const draftCalls = []
  const sendApi = loadApi({
    GmailApp: {
      search() {
        replyCalls.push('search')
        return [
          {
            createDraftReply() {
              replyCalls.push('createDraftReply')
            },
            createDraftReplyAll() {
              replyCalls.push('createDraftReplyAll')
            },
          },
        ]
      },
      createDraft() {
        draftCalls.push('createDraft')
      },
      sendEmail(recipient, subject, body, options) {
        sendCalls.push({ recipient, subject, body, options })
      },
    },
  })

  const bodies = sendApi.signedContractPaymentEmailBodies_('Al Green & Kat Preen', 'couple-token')
  const result = sendApi.sendSignedContractPaymentEmail_('al@example.com', 'Al Green & Kat Preen', 'couple-token')

  assert.equal(result.sent, true)
  assert.equal(sendCalls.length, 1)
  assert.equal(sendCalls[0].recipient, 'al@example.com')
  assert.equal(sendCalls[0].subject, "You're almost booked! One last step")
  assert.equal(sendCalls[0].body, bodies.text)
  assert.equal(sendCalls[0].options.htmlBody, bodies.html)
  assert.equal(replyCalls.length, 0)
  assert.equal(draftCalls.length, 0)
  assert.equal(source.includes("signedContractDraftBodies_"), false)
  assert.equal(source.includes("draftCoupleReply_(email, signedContract"), false)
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

function memoryProps(initial = {}) {
  const props = { ...initial }
  return {
    props,
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return props[key] || ''
          },
          setProperty(key, value) {
            props[key] = String(value)
          },
        }
      },
    },
  }
}

test('Checkout confirm records ACH as underway and card as paid immediately', () => {
  const pendingWrites = []
  const paid = []
  const achStore = memoryProps({ STRIPE_SECRET_KEY: 'sk_test_123' })
  const achApi = loadApi({
    PropertiesService: achStore.PropertiesService,
    UrlFetchApp: {
      fetch() {
        return {
          getResponseCode() {
            return 200
          },
          getContentText() {
            return JSON.stringify({
              id: 'cs_test_ach',
              status: 'complete',
              payment_status: 'unpaid',
              payment_intent: { status: 'processing' },
              metadata: { token: 'couple-token', kind: 'retainer', method: 'ach' },
            })
          },
        }
      },
    },
  })
  achApi.coupleCheckoutRecord_ = () => ({
    couple: { sheet: {}, row: 2, token: 'couple-token' },
    fields: {},
    token: 'couple-token',
    names: 'Al Green & Kat Preen',
    email: '',
    retainer: 1000,
    balance: 2200,
    retainerPaid: false,
    balancePaid: false,
    retainerPending: false,
    balancePending: false,
  })
  achApi.setCouplePendingFlag_ = (_record, kind, pending) => {
    pendingWrites.push({ kind, pending })
    return true
  }
  achApi.findCouple_ = () => ({ token: 'couple-token' })
  achApi.paymentFor_ = () => ({
    retainerPaid: false,
    retainerPending: true,
    balancePaid: false,
    balancePending: false,
    pendingKnown: true,
  })

  const ach = achApi.confirmStripeCheckout_({ c: 'couple-token', session_id: 'cs_test_ach' })
  assert.equal(ach.ok, true)
  assert.equal(ach.state, 'pending')
  assert.equal(ach.payment.retainerPending, true)
  assert.equal(ach.payment.retainerPaid, false)
  assert.deepEqual(pendingWrites, [{ kind: 'retainer', pending: true }])
  assert.match(achStore.props.STRIPE_PENDING_PAYMENTS, /cs_test_ach/)

  const cardStore = memoryProps({ STRIPE_SECRET_KEY: 'sk_test_123' })
  const cardApi = loadApi({
    PropertiesService: cardStore.PropertiesService,
    UrlFetchApp: {
      fetch() {
        return {
          getResponseCode() {
            return 200
          },
          getContentText() {
            return JSON.stringify({
              id: 'cs_test_card',
              status: 'complete',
              payment_status: 'paid',
              payment_intent: { status: 'succeeded' },
              metadata: { token: 'couple-token', kind: 'retainer', method: 'card' },
            })
          },
        }
      },
    },
  })
  cardApi.coupleCheckoutRecord_ = () => ({
    couple: { sheet: {}, row: 2, token: 'couple-token' },
    fields: { txt() { return '' }, get() { return '' } },
    token: 'couple-token',
    names: 'Al Green & Kat Preen',
    email: '',
    retainer: 1000,
    balance: 2200,
    retainerPaid: false,
    balancePaid: false,
  })
  cardApi.applyPaidRetainer_ = () => {
    paid.push('retainer')
  }
  cardApi.setCouplePendingFlag_ = () => true
  cardApi.findCouple_ = () => ({ token: 'couple-token' })
  cardApi.paymentFor_ = () => ({
    retainerPaid: true,
    retainerPending: false,
    balancePaid: false,
    pendingKnown: true,
  })

  const card = cardApi.confirmStripeCheckout_({ c: 'couple-token', session_id: 'cs_test_card' })
  assert.equal(card.ok, true)
  assert.equal(card.state, 'paid')
  assert.equal(card.payment.retainerPaid, true)
  assert.deepEqual(paid, ['retainer'])
})

const SIGNED_SUBJECT =
  'eSigned Document Ready: "DRAFT Contract – Al Green & Kat Preen (2027-03-03) - 12/26/26, 3:55 PM"'
const PAY_SUBJECT = "You're almost booked! One last step"

function mockLockService({ acquired = true } = {}) {
  const state = { tryLockMs: null, released: 0 }
  return {
    state,
    LockService: {
      getScriptLock() {
        return {
          tryLock(ms) {
            state.tryLockMs = ms
            return acquired
          },
          releaseLock() {
            state.released += 1
          },
        }
      },
    },
  }
}

function mockSignedCoupleSheet({ alreadySigned = false } = {}) {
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
  ]
  const values = [
    'couple-token',
    'Al Green & Kat Preen',
    '2027-03-03',
    'Contract sent',
    '2026-12-01',
    alreadySigned ? 'https://drive.google.com/file/d/signed/view' : '',
    alreadySigned ? JSON.stringify({ 'Contract signed & linked to card': true }) : '',
    'al@example.com',
    '1000',
  ]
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
  return { sheet, values }
}

function signedContractMessage({ id = 'esign-msg-1' } = {}) {
  return {
    isDraft: () => false,
    getId: () => id,
    getFrom: () => 'Google eSignature <esignature-noreply@google.com>',
    getSubject: () => SIGNED_SUBJECT,
    getAttachments() {
      return [
        {
          getName: () => 'signed.pdf',
          getContentType: () => 'application/pdf',
        },
      ]
    },
  }
}

function loadSignedSyncApi({
  alreadySigned = false,
  processedIds = [],
  lockAcquired = true,
  searchThreads,
} = {}) {
  const store = memoryProps({
    PROCESSED_ESIGN_MSG_IDS: JSON.stringify(processedIds),
  })
  const lock = mockLockService({ acquired: lockAcquired })
  const sendCalls = []
  const draftCalls = []
  const searchQueries = []
  const couple = mockSignedCoupleSheet({ alreadySigned })
  const threads =
    searchThreads ||
    [
      {
        getMessages() {
          return [signedContractMessage()]
        },
      },
    ]
  const syncApi = loadApi({
    PropertiesService: store.PropertiesService,
    LockService: lock.LockService,
    GmailApp: {
      search(query) {
        searchQueries.push(query)
        return threads
      },
      sendEmail(recipient, subject, body, options) {
        sendCalls.push({ recipient, subject, body, options })
      },
      createDraft(recipient, subject, body, options) {
        draftCalls.push({ recipient, subject, body, options })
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
  return { syncApi, store, lock, sendCalls, draftCalls, searchQueries, couple }
}

test('signed-contract sync searches a recent e-sign window and returns immediately when nothing is new', () => {
  const empty = loadSignedSyncApi({ searchThreads: [] })
  const emptyResult = empty.syncApi.syncSignedContracts_()
  assert.deepEqual(empty.searchQueries, [
    'from:esignature-noreply@google.com subject:"eSigned Document Ready" newer_than:2d',
  ])
  assert.equal(emptyResult.checked, 0)
  assert.equal(empty.sendCalls.length, 0)
  assert.equal(empty.lock.state.tryLockMs, 5000)
  assert.equal(empty.lock.state.released, 1)

  const processed = loadSignedSyncApi({ processedIds: ['esign-msg-1'] })
  processed.syncApi.findCoupleByNameAndDate_ = () => {
    throw new Error('sheet lookup should not run for processed messages')
  }
  const processedResult = processed.syncApi.syncSignedContracts_()
  assert.equal(processedResult.checked, 0)
  assert.equal(processed.sendCalls.length, 0)
})

test('signed-contract sync sends one standalone payment email and records the message id', () => {
  const run = loadSignedSyncApi()
  const first = run.syncApi.syncSignedContracts_()
  assert.equal(first.saved, 1)
  assert.equal(run.sendCalls.length, 1)
  assert.equal(run.sendCalls[0].recipient, 'al@example.com')
  assert.equal(run.sendCalls[0].subject, PAY_SUBJECT)
  assert.equal(run.sendCalls[0].body.includes('https://andershyattmusic.com/pay/?c=couple-token'), true)
  assert.equal(run.sendCalls[0].options.htmlBody.includes('>Pay your retainer</a>'), true)
  assert.equal(run.draftCalls.length, 0)
  assert.match(run.store.props.PROCESSED_ESIGN_MSG_IDS, /esign-msg-1/)

  const second = run.syncApi.syncSignedContracts_()
  assert.equal(second.checked, 0)
  assert.equal(run.sendCalls.length, 1)
})

test('signed-contract sync does not resend when the contract is already signed', () => {
  const run = loadSignedSyncApi({ alreadySigned: true })
  const result = run.syncApi.syncSignedContracts_()
  assert.equal(result.skipped, 1)
  assert.equal(run.sendCalls.length, 0)
  assert.equal(run.draftCalls.length, 0)
  assert.match(run.store.props.PROCESSED_ESIGN_MSG_IDS, /esign-msg-1/)
})

test('signed-contract sync returns early when another run holds the lock', () => {
  const run = loadSignedSyncApi({ lockAcquired: false })
  run.syncApi.findCoupleByNameAndDate_ = () => {
    throw new Error('locked runs must not process contracts')
  }
  const result = run.syncApi.syncSignedContracts_()
  assert.equal(result.locked, true)
  assert.equal(result.checked, 0)
  assert.equal(run.sendCalls.length, 0)
  assert.equal(run.searchQueries.length, 0)
  assert.equal(run.lock.state.released, 0)
})

const SENT_SUBJECT =
  'eSignature request for "DRAFT Contract – Al Green & Kat Preen (2027-03-03) - 12/26/26, 3:55 PM"'

function sentContractMessage({ id = 'esign-sent-1' } = {}) {
  return {
    isDraft: () => false,
    getId: () => id,
    getFrom: () => 'Google eSignature <esignature-noreply@google.com>',
    getSubject: () => SENT_SUBJECT,
  }
}

function loadSentSyncApi({
  processedIds = [],
  lockAcquired = true,
  searchThreads,
  alreadySent = false,
} = {}) {
  const store = memoryProps({
    PROCESSED_ESIGN_SENT_MSG_IDS: JSON.stringify(processedIds),
  })
  const lock = mockLockService({ acquired: lockAcquired })
  const searchQueries = []
  const advances = []
  const couple = mockCoupleSheet(alreadySent ? 'Contract sent' : 'Brochure submitted')
  const threads =
    searchThreads ||
    [
      {
        getMessages() {
          return [sentContractMessage()]
        },
      },
    ]
  const syncApi = loadApi({
    PropertiesService: store.PropertiesService,
    LockService: lock.LockService,
    GmailApp: {
      search(query) {
        searchQueries.push(query)
        return threads
      },
    },
  })
  syncApi.findCoupleByNameAndDate_ = () => ({
    sheet: couple.sheet,
    row: 2,
    names: 'Al Green & Kat Preen',
    date: '2027-03-03',
  })
  syncApi.syncLeadFromCouple_ = () => {}
  const originalAdvance = syncApi.advanceCoupleToContractSent_
  syncApi.advanceCoupleToContractSent_ = (found) => {
    advances.push(found)
    return originalAdvance(found)
  }
  return { syncApi, store, lock, searchQueries, advances, couple }
}

test('sent-contract sync searches a recent e-sign window and returns immediately when nothing is new', () => {
  const empty = loadSentSyncApi({ searchThreads: [] })
  const emptyResult = empty.syncApi.syncSentContracts_()
  assert.deepEqual(empty.searchQueries, [
    'from:esignature-noreply@google.com subject:"eSignature request for" newer_than:2d',
  ])
  assert.equal(emptyResult.checked, 0)
  assert.equal(empty.advances.length, 0)
  assert.equal(empty.lock.state.tryLockMs, 5000)
  assert.equal(empty.lock.state.released, 1)

  const processed = loadSentSyncApi({ processedIds: ['esign-sent-1'] })
  processed.syncApi.findCoupleByNameAndDate_ = () => {
    throw new Error('sheet lookup should not run for processed messages')
  }
  const processedResult = processed.syncApi.syncSentContracts_()
  assert.equal(processedResult.checked, 0)
  assert.equal(processed.advances.length, 0)
})

test('sent-contract sync advances a pre-contract card and records the message id', () => {
  const run = loadSentSyncApi()
  const first = run.syncApi.syncSentContracts_()
  assert.equal(first.moved, 1)
  assert.equal(run.advances.length, 1)
  assert.equal(run.couple.values[3], 'Contract sent')
  assert.match(run.store.props.PROCESSED_ESIGN_SENT_MSG_IDS, /esign-sent-1/)

  const second = run.syncApi.syncSentContracts_()
  assert.equal(second.checked, 0)
  assert.equal(run.advances.length, 1)
})

test('sent-contract sync does not move a card that is already Contract sent', () => {
  const run = loadSentSyncApi({ alreadySent: true })
  const result = run.syncApi.syncSentContracts_()
  assert.equal(result.skipped, 1)
  assert.equal(result.moved, 0)
  assert.equal(run.couple.values[3], 'Contract sent')
  assert.match(run.store.props.PROCESSED_ESIGN_SENT_MSG_IDS, /esign-sent-1/)
})

test('sent-contract sync returns early when another run holds the lock', () => {
  const run = loadSentSyncApi({ lockAcquired: false })
  run.syncApi.findCoupleByNameAndDate_ = () => {
    throw new Error('locked runs must not process sent contracts')
  }
  const result = run.syncApi.syncSentContracts_()
  assert.equal(result.locked, true)
  assert.equal(result.checked, 0)
  assert.equal(run.advances.length, 0)
  assert.equal(run.searchQueries.length, 0)
  assert.equal(run.lock.state.released, 0)
})

function loadContractTriggerApi({
  sentThreads,
  signedThreads,
  lockAcquired = true,
  sentProcessedIds = [],
  signedProcessedIds = [],
} = {}) {
  const store = memoryProps({
    PROCESSED_ESIGN_SENT_MSG_IDS: JSON.stringify(sentProcessedIds),
    PROCESSED_ESIGN_MSG_IDS: JSON.stringify(signedProcessedIds),
  })
  const lock = mockLockService({ acquired: lockAcquired })
  const sendCalls = []
  const searchQueries = []
  const couple = mockSignedCoupleSheet()
  couple.values[3] = 'Brochure submitted'
  const sent =
    sentThreads ||
    [
      {
        getMessages() {
          return [sentContractMessage()]
        },
      },
    ]
  const signed =
    signedThreads ||
    [
      {
        getMessages() {
          return [signedContractMessage()]
        },
      },
    ]
  const syncApi = loadApi({
    PropertiesService: store.PropertiesService,
    LockService: lock.LockService,
    GmailApp: {
      search(query) {
        searchQueries.push(query)
        if (String(query).includes('eSignature request for')) return sent
        if (String(query).includes('eSigned Document Ready')) return signed
        return []
      },
      sendEmail(recipient, subject, body, options) {
        sendCalls.push({ recipient, subject, body, options })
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
  syncApi.syncLeadFromCouple_ = () => {}
  return { syncApi, store, lock, sendCalls, searchQueries, couple }
}

test('the 1-minute contract trigger runs sent-contract detection and signed-contract detection', () => {
  const run = loadContractTriggerApi()
  const result = run.syncApi.syncSignedContracts()
  assert.equal(result.ok, true)
  assert.equal(result.sentContracts.moved, 1)
  assert.equal(result.signedContracts.saved, 1)
  assert.deepEqual(run.searchQueries, [
    'from:esignature-noreply@google.com subject:"eSignature request for" newer_than:2d',
    'from:esignature-noreply@google.com subject:"eSigned Document Ready" newer_than:2d',
  ])
  assert.equal(run.couple.values[3], 'Contract sent')
  assert.equal(run.sendCalls.length, 1)
  assert.match(run.store.props.PROCESSED_ESIGN_SENT_MSG_IDS, /esign-sent-1/)
  assert.match(run.store.props.PROCESSED_ESIGN_MSG_IDS, /esign-msg-1/)
  assert.equal(run.lock.state.released, 2)

  const second = run.syncApi.syncSignedContracts()
  assert.equal(second.sentContracts.checked, 0)
  assert.equal(second.signedContracts.checked, 0)
  assert.equal(run.sendCalls.length, 1)
})

test('the 1-minute contract trigger still runs signed-contract detection when sent-contract detection throws', () => {
  const run = loadContractTriggerApi()
  run.syncApi.syncSentContracts_ = () => {
    throw new Error('sent boom')
  }
  const result = run.syncApi.syncSignedContracts()
  assert.equal(result.ok, false)
  assert.equal(result.sentContracts.ok, false)
  assert.equal(result.signedContracts.saved, 1)
  assert.equal(run.sendCalls.length, 1)
})

test('the 1-minute contract trigger still records sent contracts when signed-contract detection throws', () => {
  const run = loadContractTriggerApi()
  run.syncApi.syncSignedContracts_ = () => {
    throw new Error('signed boom')
  }
  const result = run.syncApi.syncSignedContracts()
  assert.equal(result.ok, false)
  assert.equal(result.sentContracts.moved, 1)
  assert.equal(result.signedContracts.ok, false)
  assert.equal(run.couple.values[3], 'Contract sent')
  assert.equal(run.sendCalls.length, 0)
})

test('the 1-minute contract trigger skips both steps cleanly when another run holds the lock', () => {
  const run = loadContractTriggerApi({ lockAcquired: false })
  run.syncApi.findCoupleByNameAndDate_ = () => {
    throw new Error('locked trigger runs must not process contracts')
  }
  const result = run.syncApi.syncSignedContracts()
  assert.equal(result.ok, true)
  assert.equal(result.sentContracts.locked, true)
  assert.equal(result.signedContracts.locked, true)
  assert.equal(run.searchQueries.length, 0)
  assert.equal(run.sendCalls.length, 0)
  assert.equal(run.lock.state.released, 0)
})

test('installSignedContractTrigger replaces any existing 1-minute signed-contract trigger', () => {
  const deleted = []
  const created = []
  const triggerApi = loadApi({
    ScriptApp: {
      getProjectTriggers() {
        return [
          {
            getHandlerFunction() {
              return 'syncSignedContracts'
            },
          },
          {
            getHandlerFunction() {
              return 'syncRepliedInquiries'
            },
          },
        ]
      },
      deleteTrigger(trigger) {
        deleted.push(trigger.getHandlerFunction())
      },
      newTrigger(handler) {
        const builder = {
          timeBased() {
            return builder
          },
          everyMinutes(minutes) {
            created.push({ handler, minutes })
            return builder
          },
          create() {
            return { handler }
          },
        }
        return builder
      },
    },
  })

  triggerApi.installSignedContractTrigger()
  assert.deepEqual(deleted, ['syncSignedContracts'])
  assert.deepEqual(created, [{ handler: 'syncSignedContracts', minutes: 1 }])
  assert.equal(source.includes("everyMinutes(1)"), true)
  const triggerAt = source.indexOf('function syncSignedContracts()')
  const sentAt = source.indexOf('result.sentContracts = syncSentContracts_()', triggerAt)
  const signedAt = source.indexOf('result.signedContracts = syncSignedContracts_()', triggerAt)
  assert.equal(triggerAt > -1, true)
  assert.equal(sentAt > triggerAt, true)
  assert.equal(signedAt > sentAt, true)
})

test('retainer received still creates an unsent draft instead of sending mail', () => {
  assert.equal(
    source.includes('if (record.email) draftCoupleReply_(record.email, retainerReceivedDraftBodies_'),
    true,
  )
  assert.equal(source.includes('sendSignedContractPaymentEmail_'), true)
  const sendCalls = []
  const draftCalls = []
  const draft = gmailDraft({
    to: 'al@example.com',
    subject: 'Your date is locked in',
  })
  const retainerApi = loadApi({
    GmailApp: {
      search() {
        return []
      },
      createDraft(recipient, subject, body, options) {
        draftCalls.push({ recipient, subject, body, options })
        return draft
      },
      sendEmail(recipient, subject, body, options) {
        sendCalls.push({ recipient, subject, body, options })
      },
    },
  })
  const bodies = retainerApi.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token')
  const result = retainerApi.draftCoupleReply_('al@example.com', bodies)
  assert.equal(result.created, true)
  assert.equal(draftCalls.length, 1)
  assert.equal(draftCalls[0].recipient, 'al@example.com')
  assert.equal(sendCalls.length, 0)
})
