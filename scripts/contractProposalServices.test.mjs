import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const brochure = readFileSync(join(root, 'public/brochure/index.html'), 'utf8')

function pad2(n) {
  return String(n).padStart(2, '0')
}

function loadContractApi() {
  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') {
          return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
        }
        if (pattern === 'EEEE, MMMM d, yyyy') {
          const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
          const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
          return weekdays[date.getUTCDay()] + ', ' + months[date.getUTCMonth()] + ' ' + date.getUTCDate() + ', ' + date.getUTCFullYear()
        }
        throw new Error('unexpected date pattern: ' + pattern)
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

const api = loadContractApi()

const FULL_PACKAGES = {
  solo: {
    header: 'Full Wedding Package \u2014 Solo Guitar & Vocals',
    overview: 'Live music and DJ services for up to 6 hours with Anders. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Solo Music',
    liveDesc: 'Anders on vocals and guitar.',
  },
  ben: {
    header: 'Full Wedding Package \u2014 Guitar & Violin Duo',
    overview: 'Live music and DJ services for up to 6 hours with Anders and Ben. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Duo Music',
    liveDesc: 'Anders sings lead and plays guitar, and Ben adds violin and backup vocals.',
  },
  angella: {
    header: 'Full Wedding Package \u2014 Guitar & Percussion Duo',
    overview: 'Live music and DJ services for up to 6 hours with Anders and Angella. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Duo Music',
    liveDesc: 'Anders sings lead and plays guitar, and Angella adds light percussion and vocals, mostly harmonies with a few leads.',
  },
  trio: {
    header: 'Full Wedding Package \u2014 Trio (Guitar, Violin & Percussion)',
    overview: 'Live music and DJ services for up to 6 hours with Anders, Ben and Angella. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Trio Music',
    liveDesc: 'Anders sings lead and plays guitar, Ben adds violin and backup vocals, and Angella adds light percussion and vocals, mostly harmonies with a few leads.',
  },
}

function services(plan, input = {}, values = {}) {
  return api.contractProposalServices_(
    {
      templateKey: plan.templateKey,
      packageId: plan.packageId,
      photoBooth: !!plan.photoBooth,
      isWedding: plan.isWedding !== false,
    },
    input,
    values,
  )
}

function texts(items) {
  return items.map((item) => item.text)
}

function subs(items) {
  const titles = []
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'sub') titles.push(items[i].text)
  }
  return titles
}

function joined(items) {
  return texts(items).join('\n')
}

function assertLayout(items, header, overview, expectedSubs) {
  assert.equal(items[0].kind, 'header')
  assert.equal(items[0].text, header)
  assert.equal(items[1].kind, 'desc')
  assert.equal(items[1].text, overview)
  assert.deepEqual(subs(items), expectedSubs)
  assert.equal(items.filter((item) => item.kind === 'header').length, 1)
  assert.equal(items.filter((item) => item.kind === 'desc').length, 1)
  for (let i = 2; i < items.length; i += 2) {
    assert.equal(items[i].kind, 'sub')
    assert.equal(items[i + 1].kind, 'subdesc')
    assert.ok(items[i].text)
    assert.ok(items[i + 1].text)
  }
}

function assertCopyRules(items) {
  const copy = joined(items)
  assert.equal(/\bthe client\b/i.test(copy), false)
  assert.equal(/Sound System Rental/i.test(copy), false)
  assert.equal(/Anders (DJs|is your DJ|will DJ)/i.test(copy), false)
  assert.equal(/Ben (DJs|is your DJ|will DJ)/i.test(copy), false)
  assert.equal(/Angella (DJs|is your DJ|will DJ)/i.test(copy), false)
  if (copy.includes('Dance Floor Lighting')) {
    assert.match(copy, /5\u20139 uplights/)
    assert.match(copy, /use them or skip them/)
  }
  if (copy.includes('DJ & Emcee Services')) {
    assert.match(copy, /Your DJ/)
  }
}

function brochureDetail(packageId) {
  const match = brochure.match(new RegExp('id="in-' + packageId + '-d">([\\s\\S]*?)</div>'))
  assert.ok(match, 'missing brochure detail for ' + packageId)
  return match[1]
    .replace(/<span class="more-short">[\s\S]*?<\/span>/g, '')
    .replace(/<button[\s\S]*?<\/button>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

test('brochure package summaries and live lineups stay the source of truth', () => {
  for (const [id, expected] of Object.entries(FULL_PACKAGES)) {
    const detail = brochureDetail(id)
    assert.equal(detail.includes(expected.overview), true, id + ' overview')
    assert.equal(detail.includes(expected.liveTitle + ' ' + expected.liveDesc), true, id + ' live lineup')
    assert.equal(api.CONTRACT_PACKAGES[id].description, expected.overview)
    assert.equal(api.CONTRACT_PACKAGES[id].liveTitle, expected.liveTitle)
    assert.equal(api.CONTRACT_PACKAGES[id].liveDescription, expected.liveDesc)
  }
  assert.equal(
    brochureDetail('live').includes('Up to 2 hours of live guitar and vocals with Anders, usually covering pre-ceremony, ceremony, and cocktail hour.'),
    true,
  )
  assert.equal(brochureDetail('live').includes('Live Solo Music Anders on vocals and guitar.'), true)
  assert.equal(
    brochureDetail('dj').includes('DJ and emcee services for up to 6 hours, with the sound system, wireless mics, and dance floor lighting included.'),
    true,
  )
})

test('full wedding packages use the brochure overview and an indented live music subsection', () => {
  for (const [id, expected] of Object.entries(FULL_PACKAGES)) {
    const items = services({ templateKey: 'liveDj', packageId: id })
    assertLayout(items, expected.header, expected.overview, [
      expected.liveTitle,
      'DJ & Emcee Services',
      'Sound System',
      'Dance Floor Lighting',
    ])
    assert.equal(items[3].text, expected.liveDesc)
    assert.equal(joined(items).includes('Live music for your ceremony and cocktail hour'), false)
    assert.equal(joined(items).includes('Professional DJ & Emcee Services'), false)
    assertCopyRules(items)
  }
})

test('Angella packages keep her on the live portions only', () => {
  for (const id of ['angella', 'trio']) {
    const items = services({ templateKey: 'liveDj', packageId: id })
    const live = items.find((item, index) => items[index - 1]?.text === FULL_PACKAGES[id].liveTitle)
    const dj = items.find((item, index) => items[index - 1]?.text === 'DJ & Emcee Services')
    assert.match(live.text, /Angella/)
    assert.equal(/Angella/.test(dj.text), false)
    assert.equal(/Angella/.test(items[1].text) && /DJ/.test(items[1].text), true)
  }
})

test('full wedding packages can add photo booth and overtime without dropping included services', () => {
  const items = services(
    { templateKey: 'liveDj', packageId: 'trio', photoBooth: true },
    { musicExtraHour: true, musicExtraHours: 1 },
    { END_TIME: '11:00 PM', PB_HOURS: '4', PB_START_TIME: '6:00 PM', PB_END_TIME: '10:00 PM' },
  )
  assertLayout(
    items,
    FULL_PACKAGES.trio.header,
    FULL_PACKAGES.trio.overview,
    [
      'Live Trio Music',
      'DJ & Emcee Services',
      'Sound System',
      'Dance Floor Lighting',
      '1 Hour of Music Overtime',
      '4-Hour Photo Booth',
    ],
  )
  assert.match(joined(items), /Photo booth fun for your guests from 6:00 PM to 10:00 PM, with an onsite attendant included/)
  assert.equal(subs(items).filter((title) => /Photo Booth/.test(title)).length, 1)
  assertCopyRules(items)
})

test('live music only keeps the brochure overview and lists live solo music plus sound', () => {
  const wedding = services({ templateKey: 'liveOnly', packageId: 'live' })
  assertLayout(
    wedding,
    'Live Music Only \u2014 Ceremony & Cocktail Hour',
    'Up to 2 hours of live guitar and vocals with Anders, usually covering pre-ceremony, ceremony, and cocktail hour.',
    ['Live Solo Music', 'Sound System'],
  )
  assert.equal(wedding[3].text, 'Anders on vocals and guitar.')
  assert.equal(subs(wedding).includes('DJ & Emcee Services'), false)
  assert.equal(subs(wedding).includes('Dance Floor Lighting'), false)
  assertCopyRules(wedding)

  const event = services({ templateKey: 'liveOnly', packageId: 'live', isWedding: false })
  assertLayout(
    event,
    'Live Music Only',
    'Up to 2 hours of live guitar and vocals with Anders to set the tone for your event.',
    ['Live Solo Music', 'Sound System'],
  )
})

test('DJ only lists DJ, sound, and lighting without a live music subsection', () => {
  const items = services({ templateKey: 'djOnly', packageId: 'dj' })
  assertLayout(
    items,
    'DJ Only \u2014 DJ & Emcee',
    'DJ and emcee services for up to 6 hours, with the Sound System, wireless mics, and dance floor lighting included.',
    ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'],
  )
  assert.equal(subs(items).some((title) => /^Live /.test(title)), false)
  assertCopyRules(items)
})

test('photo booth only keeps a heading, overview, and indented included services', () => {
  const items = services(
    { templateKey: 'boothOnly', packageId: 'booth', photoBooth: true },
    {},
    { PB_HOURS: '4', PB_START_TIME: '6:00 PM', PB_END_TIME: '10:00 PM' },
  )
  assertLayout(
    items,
    'Photo Booth \u2014 Up to 4 Hours',
    'A handcrafted, open-air photo booth that gives your guests a fun, easy way to capture the night, with prints plus instant digital sharing.',
    ['Photo Booth Attendant', 'Prints & Digital Sharing', 'Setup & Breakdown'],
  )
  assert.equal(subs(items).includes('4-Hour Photo Booth'), false)
  assert.equal(subs(items).some((title) => /^Live |DJ & Emcee|Sound System|Dance Floor Lighting/.test(title)), false)
  assert.match(items[3].text, /from 6:00 PM to 10:00 PM/)
  assertCopyRules(items)
})

test('live music only and DJ only can add a photo booth once', () => {
  const live = services(
    { templateKey: 'liveOnly', packageId: 'live', photoBooth: true },
    {},
    { PB_HOURS: '5', PB_START_TIME: '5:00 PM', PB_END_TIME: '10:00 PM' },
  )
  assert.deepEqual(subs(live), ['Live Solo Music', 'Sound System', '5-Hour Photo Booth'])

  const dj = services(
    { templateKey: 'djOnly', packageId: 'dj', photoBooth: true },
    {},
    { PB_HOURS: '4' },
  )
  assert.deepEqual(subs(dj), ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting', '4-Hour Photo Booth'])
})

test('non-wedding full packages still use the live-and-DJ overview and live subsection', () => {
  const items = services({ templateKey: 'liveDj', packageId: 'ben', isWedding: false })
  assert.equal(items[1].text, FULL_PACKAGES.ben.overview)
  assert.deepEqual(subs(items), ['Live Duo Music', 'DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'])
  assert.match(items.find((item, index) => items[index - 1]?.text === 'DJ & Emcee Services').text, /party moving/)
})

test('contractValues_ builds the same proposal services for each brochure package', () => {
  for (const id of Object.keys(FULL_PACKAGES)) {
    const plan = api.contractValues_(
      {
        packageId: id,
        coupleNames: 'Jordan Hale & Sam Ortiz',
        email: 'jordan@example.com',
        eventDate: '2027-03-04',
        eventType: 'Wedding',
        lookup: false,
      },
      { lookup: false },
    )
    assert.equal(plan.templateKey, 'liveDj')
    assert.equal(plan.packageId, id)
    assert.deepEqual(
      plan.proposalServices,
      services({ templateKey: 'liveDj', packageId: id }),
    )
  }

  const live = api.contractValues_(
    { packageId: 'live', coupleNames: 'Jordan Hale & Sam Ortiz', eventDate: '2027-03-04', eventType: 'Wedding' },
    { lookup: false },
  )
  const dj = api.contractValues_(
    { packageId: 'dj', coupleNames: 'Jordan Hale & Sam Ortiz', eventDate: '2027-03-04', eventType: 'Wedding' },
    { lookup: false },
  )
  const booth = api.contractValues_(
    { packageId: 'booth', coupleNames: 'Jordan Hale & Sam Ortiz', eventDate: '2027-03-04', eventType: 'Wedding', startTime: '6:00 PM', endTime: '10:00 PM' },
    { lookup: false },
  )
  assert.deepEqual(subs(live.proposalServices), ['Live Solo Music', 'Sound System'])
  assert.deepEqual(subs(dj.proposalServices), ['DJ & Emcee Services', 'Sound System', 'Dance Floor Lighting'])
  assert.equal(booth.proposalServices[0].text.startsWith('Photo Booth'), true)
  assert.equal(booth.proposalServices[0].kind, 'header')
  assert.equal(booth.proposalServices[1].kind, 'desc')
})

test('proposal service copy stays short enough for a one-page cover', () => {
  const items = services(
    { templateKey: 'liveDj', packageId: 'trio', photoBooth: true },
    { musicExtraHour: 'yes', musicExtraHours: 0.5 },
    { END_TIME: '10:30 PM', PB_HOURS: '4', PB_START_TIME: '6:00 PM', PB_END_TIME: '10:00 PM' },
  )
  const copy = joined(items)
  assert.equal(copy.length < 1400, true)
  for (const item of items) {
    if (item.kind === 'desc' || item.kind === 'subdesc') {
      assert.equal(item.text.length < 180, true, item.text)
    }
  }
})
