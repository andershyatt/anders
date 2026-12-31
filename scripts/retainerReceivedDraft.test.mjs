import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const PLANNER_URL = 'https://andershyattmusic.com/planner/?c=couple-token'
const CALL_URL = 'https://calendar.app.google/eDaNw6DmHQ8dWAWdA'
const INTRO =
  'Just wanted to let you know I received the first payment, and now that the contract is signed, we’re officially booked! Your date is now reserved on my calendar.'
const PLANNER_REST_WEDDING =
  ' This is where you can add all the details I’ll need for the day, and it’s also a helpful way to visualize the flow of your wedding. You can open it on a mobile device or your computer.'
const PLANNER_REST_EVENT =
  ' This is where you can add all the details I’ll need for the day, and it’s also a helpful way to visualize the flow of your event. You can open it on a mobile device or your computer.'
const CALL_TEXT =
  'I’m always happy to schedule a call (' +
  CALL_URL +
  ') to go over ideas or answer any questions. If I don’t hear from you first, I’ll check in around the three-month mark and then periodically after that until everything is finalized.'
const CALL_HTML =
  'I’m always happy to <a href="' +
  CALL_URL +
  '">schedule a call</a> to go over ideas or answer any questions. If I don’t hear from you first, I’ll check in around the three-month mark and then periodically after that until everything is finalized.'

function loadApi() {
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

const api = loadApi()

function plannerText(wedding) {
  return wedding
    ? 'Here is the link to your planner, your wedding music planning page: ' + PLANNER_URL + '.' + PLANNER_REST_WEDDING
    : 'Here is the link to your planner, your event music planning page: ' + PLANNER_URL + '.' + PLANNER_REST_EVENT
}

function plannerHtml(wedding) {
  return wedding
    ? 'Here is the link to <a href="' + PLANNER_URL + '">your planner</a>, your wedding music planning page.' + PLANNER_REST_WEDDING
    : 'Here is the link to <a href="' + PLANNER_URL + '">your planner</a>, your event music planning page.' + PLANNER_REST_EVENT
}

function expectedBodies({ greeting, htmlGreeting, wedding, thanks }) {
  const text = [
    greeting,
    '',
    INTRO,
    '',
    plannerText(wedding),
    '',
    CALL_TEXT,
    '',
    thanks,
    '',
    'Best,',
    'Anders',
    '',
    '--',
    'ANDERS HYATT MUSIC',
    '(c) 215-407-8454',
    'andershyattmusic.com',
  ].join('\n')
  const html = [
    htmlGreeting ?? greeting.replace(/&/g, '&amp;'),
    '',
    INTRO,
    '',
    plannerHtml(wedding),
    '',
    CALL_HTML,
    '',
    thanks,
    '',
    'Best,',
    'Anders',
  ].join('<br>') + '<br><br>' + api.CLIENT_EMAIL_SIGNATURE_HTML
  return { text, html, subject: 'Your date is locked in' }
}

function assertDraft(actual, expected) {
  assert.equal(actual.text, expected.text)
  assert.equal(actual.html, expected.html)
  assert.equal(actual.subject, expected.subject)
  assert.equal(actual.text.includes('counter-sign'), false)
  assert.equal(actual.html.includes('counter-sign'), false)
  assert.equal(actual.text.includes('countersign'), false)
  assert.equal(/honeybook/i.test(actual.text), false)
  assert.equal(/honeybook/i.test(actual.html), false)
  assert.equal(actual.text.includes(CALL_URL), true)
  assert.equal(actual.html.includes(CALL_URL), true)
  assert.equal(actual.html.includes('<a href="' + PLANNER_URL + '">your planner</a>'), true)
  assert.equal(actual.html.includes('>HERE</a>'), false)
  assert.equal(actual.text.includes('HERE'), false)
}

test('wedding retainer draft uses the new copy, planner link, and Planning Call URL', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token')
  assertDraft(
    bodies,
    expectedBodies({
      greeting: 'Hi Al & Kat,',
      wedding: true,
      thanks: 'Thank you so much for the opportunity to perform at your wedding. I’m looking forward to the big day!',
    }),
  )
})

test('unnamed retainer drafts greet with Hi, and keep the solo Anders closing', () => {
  const bodies = api.retainerReceivedDraftBodies_('', 'couple-token')
  assert.equal(bodies.text.startsWith('Hi,\n'), true)
  assert.equal(bodies.html.startsWith('Hi,<br>'), true)
  assert.equal(bodies.text.includes('I’m looking forward to the big day!'), true)
})

test('HTML escapes couple names in the retainer greeting', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al <script> & Kat', 'couple-token')
  assert.match(bodies.html, /Hi Al &amp; Kat,/)
  assert.equal(bodies.html.includes('<script>'), false)
})

test('Anders and Ben duo names Ben in the closing line', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Anders Hyatt (DJ and emcee)\nBen Solis',
    services: { live: true, dj: true, photobooth: false },
    eventType: 'Wedding',
  })
  assert.equal(
    bodies.text.includes('Thank you so much for the opportunity to perform at your wedding. Ben and I are looking forward to the big day!'),
    true,
  )
  assert.equal(bodies.html.includes('Ben and I are looking forward to the big day!'), true)
})

test('Anders and Angella duo names Angella in the closing line', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Anders Hyatt\nAngella',
    services: { live: true, dj: true, photobooth: false },
  })
  assert.equal(bodies.text.includes('Angella and I are looking forward to the big day!'), true)
})

test('trio closing lists Ben, Angella, and I', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Anders Hyatt\nBen Solis\nAngella',
    services: { live: true, dj: true, photobooth: false },
  })
  assert.equal(bodies.text.includes('Ben, Angella, and I are looking forward to the big day!'), true)
})

test('named performers without Anders use is/are looking forward', () => {
  const one = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Ben Solis',
    services: { live: true, dj: false, photobooth: false },
  })
  const two = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Ben Solis, Angella',
    services: { live: true, dj: false, photobooth: false },
  })
  assert.equal(one.text.includes('Ben is looking forward to the big day!'), true)
  assert.equal(two.text.includes('Ben and Angella are looking forward to the big day!'), true)
})

test('photo booth attendants are excluded from named performers', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Anders Hyatt\nBen Solis\nRiley Chen\nPhoto booth attendant',
    attendant: { name: 'Riley Chen' },
    services: { live: true, dj: true, photobooth: true },
  })
  assert.equal(bodies.text.includes('Ben and I are looking forward to the big day!'), true)
  assert.equal(bodies.text.includes('Riley'), false)
  assert.equal(bodies.html.includes('Riley'), false)
})

test('photo booth only weddings thank the couple without naming attendants', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    team: 'Riley Chen (photo booth attendant)',
    attendant: { name: 'Riley Chen' },
    services: { live: false, dj: false, photobooth: true },
    eventType: 'Wedding',
  })
  assertDraft(
    bodies,
    expectedBodies({
      greeting: 'Hi Al & Kat,',
      wedding: true,
      thanks:
        'Thank you so much for booking our photo booth for your wedding. We’re looking forward to the big day!',
    }),
  )
  assert.equal(bodies.text.includes('Riley'), false)
})

test('non-wedding events use event wording in the planner, thank-you, and closing', () => {
  const bodies = api.retainerReceivedDraftBodies_('Jordan Hale', 'couple-token', {
    team: 'Anders Hyatt\nBen Solis',
    services: { live: true, dj: true, photobooth: false },
    gigType: 'Party',
  })
  assertDraft(
    bodies,
    expectedBodies({
      greeting: 'Hi Jordan,',
      wedding: false,
      thanks: 'Thank you so much for the opportunity to perform at your event. Ben and I are looking forward to the event!',
    }),
  )
  assert.equal(bodies.text.includes('wedding'), false)
  assert.equal(bodies.html.includes('wedding'), false)
  assert.equal(bodies.text.includes('the big day'), false)
})

test('photo booth only corporate events adapt the thank-you and closing', () => {
  const bodies = api.retainerReceivedDraftBodies_('Acme Corp', 'couple-token', {
    team: 'Riley Chen',
    attendant: { name: 'Riley Chen' },
    services: { live: false, dj: false, photobooth: true },
    eventType: 'Corporate Event',
  })
  assert.equal(
    bodies.text.includes(
      'Thank you so much for booking our photo booth for your event. We’re looking forward to the event!',
    ),
    true,
  )
  assert.equal(bodies.text.includes('event music planning page'), true)
  assert.equal(bodies.text.includes('Riley'), false)
})

test('booking fields from the Couples sheet drive performers, attendant, and event type', () => {
  const values = {
    Team: 'Anders Hyatt\nAngella\nRiley Chen',
    'Who did you book?': '',
    'Gig type': 'Corporate',
    'Event Type': 'Corporate Event',
    'Live music': 'Yes',
    DJ: 'Yes',
    'Photo booth': 'Yes',
    'Photo booth attendant': JSON.stringify({ name: 'Riley Chen', pay: '150', paid: false }),
  }
  const bodies = api.retainerReceivedDraftBodies_('Jordan Hale', 'couple-token', {
    fields: {
      get(name) {
        return values[name] ?? ''
      },
      txt(name) {
        return String(values[name] ?? '').trim()
      },
    },
  })
  assert.equal(bodies.text.includes('Angella and I are looking forward to the event!'), true)
  assert.equal(bodies.text.includes('Riley'), false)
  assert.equal(bodies.text.includes('event music planning page'), true)
})

test('retainer received mail stays an unsent draft', () => {
  assert.equal(
    source.includes('if (record.email) draftCoupleReply_(record.email, retainerReceivedDraftBodies_'),
    true,
  )
  assert.equal(source.includes('GmailApp.sendEmail(record.email'), false)
})

test('Who did you book? is used when Team is blank', () => {
  const bodies = api.retainerReceivedDraftBodies_('Al Green & Kat Preen', 'couple-token', {
    fields: {
      get(name) {
        if (name === 'Who did you book?') return 'Anders Hyatt, Ben Solis'
        if (name === 'Live music') return 'Yes'
        if (name === 'DJ') return 'No'
        if (name === 'Photo booth') return 'No'
        return ''
      },
      txt(name) {
        return String(this.get(name) || '').trim()
      },
    },
  })
  assert.equal(bodies.text.includes('Ben and I are looking forward to the big day!'), true)
})
