import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const THIS_TOKEN = 'gus-kay-0304'

function loadApi(overrides = {}) {
  const context = {
    Utilities: {
      formatDate() {
        return '2026-12-20'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: overrides.SpreadsheetApp || {
      flush() {},
      openById() {
        throw new Error('Spreadsheet unavailable in unit tests')
      },
    },
    Session: {
      getScriptTimeZone() {
        return 'America/Chicago'
      },
    },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    GmailApp: overrides.GmailApp || {},
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty() {
            return ''
          },
          setProperty() {},
        }
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadApi()

function gmailMessage({ from, to, cc = '', plain, html, draft = false }) {
  return {
    isDraft: () => draft,
    getFrom: () => from,
    getTo: () => to,
    getCc: () => cc,
    getDate: () => new Date('2026-12-20T18:00:00Z'),
    getPlainBody: () => plain,
    getBody: () => html == null ? `<p>${plain}</p>` : html,
  }
}

test('matching ?c=gus-kay-0304 returns true', () => {
  assert.equal(
    api.textHasBrochureLink_('Please fill out https://andershyattmusic.com/brochure/?c=gus-kay-0304', THIS_TOKEN),
    true,
  )
  assert.equal(
    api.textHasBrochureLink_('https://andershyattmusic.com/brochure?c=gus-kay-0304', THIS_TOKEN),
    true,
  )
})

test('mismatched ?c=al-kat-0303 returns false for gus-kay-0304', () => {
  assert.equal(
    api.textHasBrochureLink_('Please fill out https://andershyattmusic.com/brochure/?c=al-kat-0303', THIS_TOKEN),
    false,
  )
})

test('bare brochure URLs with no c= return true', () => {
  assert.equal(api.textHasBrochureLink_('https://andershyattmusic.com/brochure/', THIS_TOKEN), true)
  assert.equal(api.textHasBrochureLink_('https://andershyattmusic.com/brochure', THIS_TOKEN), true)
})

test('HTML links with &amp;c= match this couple and ignore another couple', () => {
  const matching =
    '<a href="https://andershyattmusic.com/brochure/?name=Gus&amp;c=gus-kay-0304">brochure</a>'
  const mismatched =
    '<a href="https://andershyattmusic.com/brochure/?name=Al&amp;c=other-token">brochure</a>'
  assert.equal(api.textHasBrochureLink_(matching, THIS_TOKEN), true)
  assert.equal(api.textHasBrochureLink_(mismatched, THIS_TOKEN), false)
})

test('URL-encoded links and case-insensitive token matching', () => {
  const encoded = 'https%3A%2F%2Fandershyattmusic.com%2Fbrochure%2F%3Fc%3Dgus-kay-0304'
  assert.equal(api.textHasBrochureLink_(encoded, THIS_TOKEN), true)
  assert.equal(
    api.textHasBrochureLink_('https://andershyattmusic.com/brochure/?c=GUS-KAY-0304', THIS_TOKEN),
    true,
  )
  assert.equal(
    api.textHasBrochureLink_('https://andershyattmusic.com/brochure/?c=gus-kay-0304', 'GUS-KAY-0304'),
    true,
  )
  assert.equal(
    api.textHasBrochureLink_(
      'https://andershyattmusic.com/brochure/?c=gus%2Dkay%2D0304',
      THIS_TOKEN,
    ),
    true,
  )
})

test('a message with another couple link and this couple link returns true', () => {
  const text = [
    'Earlier test: https://andershyattmusic.com/brochure/?c=al-kat-0303',
    'Your brochure: https://andershyattmusic.com/brochure/?c=gus-kay-0304',
  ].join('\n')
  assert.equal(api.textHasBrochureLink_(text, THIS_TOKEN), true)
})

test('calling textHasBrochureLink_ without a token keeps existing behavior', () => {
  assert.equal(api.textHasBrochureLink_('https://andershyattmusic.com/brochure/?c=al-kat-0303'), true)
  assert.equal(api.textHasBrochureLink_('https://andershyattmusic.com/brochure/?c=gus-kay-0304', ''), true)
  assert.equal(api.textHasBrochureLink_('https://andershyattmusic.com/brochure/'), true)
  assert.equal(api.textHasBrochureLink_('no brochure here'), false)
  assert.equal(
    api.textHasBrochureLink_('https%3A%2F%2Fandershyattmusic.com%2Fbrochure%2F'),
    true,
  )
})

test('messageHasBrochureLink_ uses the couple token for plain and HTML bodies', () => {
  const matching = gmailMessage({
    from: 'Anders <anders@andershyattmusic.com>',
    to: 'gus@example.com',
    plain: 'See https://andershyattmusic.com/brochure/?c=gus-kay-0304',
    html: '<p>See <a href="https://andershyattmusic.com/brochure/?c=gus-kay-0304">brochure</a></p>',
  })
  const mismatched = gmailMessage({
    from: 'Anders <anders@andershyattmusic.com>',
    to: 'gus@example.com',
    plain: 'See https://andershyattmusic.com/brochure/?c=al-kat-0303',
    html: '<p>See <a href="https://andershyattmusic.com/brochure/?name=Al&amp;c=al-kat-0303">brochure</a></p>',
  })
  assert.equal(api.messageHasBrochureLink_(matching, THIS_TOKEN), true)
  assert.equal(api.messageHasBrochureLink_(mismatched, THIS_TOKEN), false)
  assert.equal(api.messageHasBrochureLink_(mismatched), true)
})

test('inquirySentMailFlags_ does not mark Brochure sent for another couple token', () => {
  const thread = {
    getId() {
      return 'thread-1'
    },
    getMessages() {
      return [
        gmailMessage({
          from: 'Anders <anders@andershyattmusic.com>',
          to: 'gus@example.com',
          plain: 'Here is the brochure: https://andershyattmusic.com/brochure/?c=al-kat-0303',
        }),
      ]
    },
  }
  const flagsApi = loadApi({
    GmailApp: {
      search() {
        return [thread]
      },
    },
  })

  const mismatched = flagsApi.inquirySentMailFlags_(
    ['gus@example.com'],
    '2026-12-01',
    '2026-12-01',
    THIS_TOKEN,
  )
  assert.equal(mismatched.replied, true)
  assert.equal(mismatched.brochure, false)

  const matchingThread = {
    getId() {
      return 'thread-2'
    },
    getMessages() {
      return [
        gmailMessage({
          from: 'Anders <anders@andershyattmusic.com>',
          to: 'gus@example.com',
          plain: 'Here is the brochure: https://andershyattmusic.com/brochure/?c=gus-kay-0304',
        }),
      ]
    },
  }
  const matchingApi = loadApi({
    GmailApp: {
      search() {
        return [matchingThread]
      },
    },
  })
  const matching = matchingApi.inquirySentMailFlags_(
    ['gus@example.com'],
    '2026-12-01',
    '2026-12-01',
    THIS_TOKEN,
  )
  assert.equal(matching.brochure, true)

  const unscoped = flagsApi.inquirySentMailFlags_(['gus@example.com'], '2026-12-01', '2026-12-01')
  assert.equal(unscoped.brochure, true)
})
