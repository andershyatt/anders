import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { CACHE_API_URL } from '../planner/config.ts'
import { adminCouple, adminList } from './api.ts'
import { cardSavePatch } from './cardEdits.ts'
import { cardTokenFromParam, readCardToken, readRemindersView, urlWithCard, urlWithRemindersView } from './cardRoute.ts'
import { mailtoHref, phoneDigits, smsHref, telHref } from './contactLinks.ts'
import { LEAD_STAGES, stageTone } from './leadStage.ts'
import { formatTip, tipAmount } from './tip.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'
import { websiteHref } from './websiteLink.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function couple(partial: Partial<PipelineCouple> = {}): PipelineCouple {
  return {
    token: 'wedding-preview',
    names: 'Jordan & Sam',
    date: '2027-05-15',
    venue: 'The Example Barn',
    venueAddress: '',
    eventType: 'Wedding',
    gigType: 'Wedding',
    moreInfo: '',
    leadSource: 'Website',
    lockDays: '7',
    contractLink: '',
    dateBooked: '',
    clientEmail: 'jordan@example.com',
    clientPhone: '(215) 555-0100',
    startTime: '4:00 PM',
    length: '5 hours',
    guestCount: '120',
    services: { live: true, dj: true, photobooth: false },
    team: '',
    privateNotes: '',
    bookingStatus: 'Booked',
    genderNeutral: false,
    knownVenue: true,
    photo: '',
    totalFee: '',
    totalPaid: false,
    retainer: '',
    retainerPaid: false,
    balance: '',
    balancePaid: false,
    teamPay: {},
    boothStart: '',
    boothEnd: '',
    attendant: { ...EMPTY_ATTENDANT },
    pskPaid: false,
    bookingTasks: {},
    tip: '75',
    ...partial,
  }
}

test('each pipeline stage has its own filter color class', () => {
  const tones = LEAD_STAGES.map((stage) => stageTone(stage))
  assert.deepEqual(tones, [
    'inquiry',
    'follow-up',
    'brochure-sent',
    'brochure-submitted',
    'contract-sent',
    'booked',
    'done',
    'archive',
  ])
  assert.equal(new Set(tones).size, LEAD_STAGES.length)
  assert.equal(stageTone('Inquiry'), 'inquiry')
  assert.equal(stageTone('Follow up'), 'follow-up')
})

test('contact links strip phone formatting and only build hrefs for real values', () => {
  assert.equal(phoneDigits('(215) 555-0100'), '2155550100')
  assert.equal(phoneDigits('+1 (215) 555-0100'), '+12155550100')
  assert.equal(telHref('215-555-0100'), 'tel:2155550100')
  assert.equal(smsHref('215-555-0100'), 'sms:2155550100')
  assert.equal(telHref(''), '')
  assert.equal(mailtoHref('jordan@example.com'), 'mailto:jordan@example.com')
  assert.equal(mailtoHref('not-an-email'), '')
})

test('wedding website links add https when the scheme is missing', () => {
  assert.equal(websiteHref('averyjordan.example.com'), 'https://averyjordan.example.com')
  assert.equal(websiteHref('https://zola.com/wedding/avery'), 'https://zola.com/wedding/avery')
  assert.equal(websiteHref('javascript:alert(1)'), '')
  assert.equal(websiteHref(''), '')
})

test('tip amounts format as currency only when greater than zero', () => {
  assert.equal(tipAmount('$75.50'), 75.5)
  assert.equal(formatTip('75'), '$75.00')
  assert.equal(formatTip('0'), '')
  assert.equal(formatTip(''), '')
  assert.equal(formatTip('-5'), '')
})

test('card URLs keep fixture params and reopen the same token', () => {
  assert.equal(cardTokenFromParam('wedding'), 'wedding-preview')
  assert.equal(cardTokenFromParam('wedding-open'), 'wedding-preview')
  assert.equal(readCardToken('?fixture=1&card=lead-inquiry'), 'lead-inquiry')
  assert.equal(
    urlWithCard('https://example.com/pipeline/?fixture=1&stage=Inquiry', 'wedding-preview'),
    '/pipeline/?fixture=1&stage=Inquiry&card=wedding-preview',
  )
  assert.equal(urlWithCard('https://example.com/pipeline/?card=wedding-preview&fixture=1', ''), '/pipeline/?fixture=1')
  assert.equal(readRemindersView('?view=reminders'), true)
  assert.equal(urlWithRemindersView('https://example.com/pipeline/?fixture=1&card=wedding-preview', true), '/pipeline/?fixture=1&card=wedding-preview&view=reminders')
})

test('card saves never include Tip', () => {
  const saved = couple()
  const edited = couple({ tip: '200', venue: 'New Barn' })
  const patch = cardSavePatch(saved, edited)
  assert.equal('tip' in patch, false)
  assert.equal(patch.venue, 'New Barn')

  const source = readFileSync(join(root, 'Code.gs'), 'utf8')
  const setStatus = source.slice(source.indexOf('function adminSetStatus_'), source.indexOf('function writeCoupleTeam_'))
  assert.equal(setStatus.includes('body.tip'), false)
  assert.equal(setStatus.includes("'Tip'"), false)
  assert.match(source, /tip: txt\('Tip'\)/)
})

test('adminList and adminCouple keep tip from the payload', async () => {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    assert.equal(url, CACHE_API_URL)
    return new Response(
      JSON.stringify({
        ok: true,
        couple: { token: 'keegan-carolyn-0424', names: 'Keegan & Carolyn', tip: '40' },
        couples: [{ token: 'keegan-carolyn-0424', names: 'Keegan & Carolyn', tip: 25 }],
        fields: {},
        leadSources: [],
      }),
      { headers: { 'Content-Type': 'application/json' } },
    )
  }) as typeof fetch

  try {
    const list = await adminList('secret')
    assert.equal(list.couples[0]?.tip, '25')
    const detail = await adminCouple('secret', 'keegan-carolyn-0424')
    assert.equal(detail.tip, '40')
  } finally {
    globalThis.fetch = original
  }
})

test('couple cards open as a page with contact actions, website links, and tip', () => {
  const app = readFileSync(join(root, 'src/pipeline/PipelineApp.tsx'), 'utf8')
  const notebook = readFileSync(join(root, 'src/pipeline/GigNotebook.tsx'), 'utf8')
  assert.match(app, /pipeline-card-page__pin/)
  assert.match(app, /Open planner/)
  const css = readFileSync(join(root, 'src/pipeline/pipeline.css'), 'utf8')
  assert.match(css, /pipeline-card-page__pin \{[\s\S]*calc\(14px \+ env\(safe-area-inset-left\)\)/)
  assert.match(css, /pipeline-card-page__pin \{[\s\S]*calc\(14px \+ env\(safe-area-inset-right\)\)/)
  assert.match(notebook, /pipeline-notes-grow/)
  assert.match(notebook, /fitNotesTextarea/)
  assert.match(app, /readCardToken/)
  assert.match(app, /popstate/)
  assert.match(app, /loadCouplePhoto/)
  assert.match(app, /cardPhotoForDisplay/)
  assert.match(app, /cardPhotoSrcSet/)
  assert.equal(app.includes('listPhotoForDisplay'), false)
  assert.equal(app.includes('pipeline-list-photo'), false)
  assert.equal(app.includes('adminPhotos'), false)
  assert.match(app, /RemindersButton/)
  assert.match(app, /openReminders/)
  assert.match(app, /readRemindersView/)
  const remindersUi = readFileSync(join(root, 'src/pipeline/RemindersPanel.tsx'), 'utf8')
  assert.match(remindersUi, /See all reminders/)
  assert.match(remindersUi, /Done/)
  assert.equal(app.includes('expandedCards'), false)
  assert.match(notebook, /Call/)
  assert.match(notebook, /Text/)
  assert.match(notebook, /Email/)
  assert.match(notebook, /telHref/)
  assert.match(notebook, /smsHref/)
  assert.match(notebook, /mailtoHref/)
  assert.match(notebook, /Wedding website/)
  assert.match(notebook, /websiteHref/)
  assert.match(notebook, /Tip \{tipLabel\}/)
  assert.match(notebook, /noteLinks/)
  assert.match(notebook, /pipeline-note-link/)
  assert.equal(notebook.includes('changeField({ tip'), false)
})

test('adminList_ reads Tip from the Couples sheet', () => {
  const source = readFileSync(join(root, 'Code.gs'), 'utf8')
  const headers = ['Token', 'Couple Names', 'Event Date', 'Status', 'Tip']
  const values = ['keegan-carolyn-0424', 'Keegan & Carolyn', '2027-04-24', 'active', '75']
  const sheet = {
    getLastRow: () => 2,
    getLastColumn: () => headers.length,
    getRange: (row: number, column: number, numRows = 1, numColumns = 1) => ({
      getValues: () => {
        const out: unknown[][] = []
        for (let index = 0; index < numRows; index++) {
          const sourceRow = row + index === 1 ? headers : values
          out.push(sourceRow.slice(column - 1, column - 1 + numColumns))
        }
        return out
      },
      getDisplayValues: () => {
        const out: string[][] = []
        for (let index = 0; index < numRows; index++) {
          const sourceRow = row + index === 1 ? headers : values
          out.push(sourceRow.slice(column - 1, column - 1 + numColumns).map((item) => String(item ?? '')))
        }
        return out
      },
    }),
  }
  const context = {
    console,
    Logger: { log() {} },
    SpreadsheetApp: {
      openById: () => ({
        getSheetByName: (name: string) => (name === 'Couples' ? sheet : { getLastRow: () => 1, getLastColumn: () => 0, getRange: () => ({ getValues: () => [[]], getDisplayValues: () => [['']] }) }),
        getSpreadsheetTimeZone: () => 'Etc/GMT',
      }),
      flush() {},
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text: string) => ({
        text,
        setMimeType: () => ({ getContent: () => text }),
      }),
    },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => '', setProperty() {} }) },
    DriveApp: {},
    Utilities: { formatDate: () => '2027-04-24' },
    Session: { getScriptTimeZone: () => 'Etc/GMT' },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  const api = context as unknown as {
    coupleSummary_: (get: (name: string) => unknown, txt: (name: string) => string, date: string) => { tip: string }
    headerRow_: (sh: unknown) => string[]
  }
  const summary = api.coupleSummary_(
    (name) => {
      const index = headers.indexOf(name)
      return index === -1 ? '' : values[index]
    },
    (name) => {
      const index = headers.indexOf(name)
      return index === -1 ? '' : String(values[index] ?? '')
    },
    '2027-04-24',
  )
  assert.equal(summary.tip, '75')
})
