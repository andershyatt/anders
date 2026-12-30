import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const brochure = readFileSync(join(root, 'public/brochure/index.html'), 'utf8')
const timingSource = readFileSync(join(root, 'public/brochure/booth-timing.js'), 'utf8')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const timingContext = { module: { exports: {} }, globalThis: {} }
vm.createContext(timingContext)
vm.runInContext(timingSource, timingContext)
const timing = timingContext.module.exports

function plain(value) {
  return JSON.parse(JSON.stringify(value))
}

function loadApi() {
  const context = {
    Utilities: {
      formatDate() {
        return '2026-12-28'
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

test('brochure page loads the booth timing helper and keeps the window note copy', () => {
  assert.match(brochure, /<script src="booth-timing\.js"><\/script>/)
  assert.match(brochure, /id="boothWindowNote"/)
  assert.match(timingSource, /The photo booth runs during the music, between /)
  assert.match(brochure, /An estimate for the times is fine; they can always be adjusted later\./)
  assert.match(brochure, /Most couples book music to start up to 30 minutes prior to the ceremony start time/)
})

test('default booth times use the final 4 hours of a 6-hour package', () => {
  assert.deepEqual(plain(timing.defaultBoothTimes('16:00', '22:00')), { start: '18:00', end: '22:00' })
  assert.deepEqual(plain(timing.defaultBoothTimes('4:00 PM', '10:00 PM')), { start: '18:00', end: '22:00' })
})

test('default booth times cover a music window that crosses midnight', () => {
  assert.equal(timing.spanMinutes('18:00', '00:00'), 360)
  assert.deepEqual(plain(timing.defaultBoothTimes('18:00', '00:00')), { start: '20:00', end: '00:00' })
  assert.equal(timing.to12('00:00'), '12:00 AM')
  assert.equal(timing.windowNote('18:00', '00:00'), 'The photo booth runs during the music, between 6:00 PM and 12:00 AM.')
})

test('default booth times use the whole window when music is 2 hours or shorter', () => {
  assert.deepEqual(plain(timing.defaultBoothTimes('15:00', '17:00')), { start: '15:00', end: '17:00' })
  assert.deepEqual(plain(timing.defaultBoothTimes('15:00', '16:30')), { start: '15:00', end: '16:30' })
})

test('default booth start is music start plus 2 hours when the window is longer than 2 hours', () => {
  assert.deepEqual(plain(timing.defaultBoothTimes('21:00', '23:30')), { start: '23:00', end: '23:30' })
})

test('booth options stay inside the music window, including overnight', () => {
  assert.deepEqual(plain(timing.boothStartOptions('18:00', '00:00')), [
    '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30',
  ])
  assert.deepEqual(plain(timing.boothEndOptions('18:00', '00:00', '20:00')), [
    '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30', '00:00',
  ])
  assert.equal(timing.isInsideWindow('18:00', '00:00', '20:00', '00:00'), true)
  assert.equal(timing.isInsideWindow('18:00', '00:00', '17:30', '00:00'), false)
  assert.equal(timing.isInsideWindow('18:00', '00:00', '20:00', '00:30'), false)
})

test('clamping keeps manual booth times inside a shifted music window', () => {
  assert.deepEqual(
    plain(timing.clampBoothTimes('17:00', '23:00', '19:00', '23:00')),
    { start: '19:00', end: '23:00', clamped: false },
  )
  assert.deepEqual(
    plain(timing.clampBoothTimes('18:00', '23:00', '17:00', '23:30')),
    { start: '18:00', end: '23:00', clamped: true },
  )
  assert.deepEqual(
    plain(timing.clampBoothTimes('19:00', '01:00', '20:00', '00:00')),
    { start: '20:00', end: '00:00', clamped: false },
  )
  const overnight = timing.clampBoothTimes('20:00', '01:00', '18:00', '02:00')
  assert.equal(overnight.start, '20:00')
  assert.equal(overnight.end, '01:00')
  assert.equal(overnight.clamped, true)
})

test('booth overtime still follows the resulting booth hours', () => {
  assert.equal(timing.boothHours('20:00', '00:00'), 4)
  assert.equal(timing.boothHours('19:00', '00:00'), 5)
})

test('server leaves valid and incomplete brochure booth times unchanged', () => {
  const api = loadApi()
  const valid = {
    photoBooth: true,
    photoBoothExtraHour: false,
    photoBoothExtraHours: 0,
    photoBoothExtraHourPrice: 0,
    estimateTotal: 5000,
    retainer: 2000,
    timeline: {
      musicStart: '6:00 PM',
      musicEnd: '12:00 AM',
      photoBoothStart: '8:00 PM',
      photoBoothEnd: '12:00 AM',
    },
  }
  api.brochureApplyBoothWindow_(valid)
  assert.equal(valid.timeline.photoBoothStart, '8:00 PM')
  assert.equal(valid.timeline.photoBoothEnd, '12:00 AM')
  assert.equal(valid.estimateTotal, 5000)

  const missingBooth = {
    photoBooth: true,
    timeline: { musicStart: '6:00 PM', musicEnd: '12:00 AM' },
  }
  api.brochureApplyBoothWindow_(missingBooth)
  assert.equal(missingBooth.timeline.photoBoothStart, undefined)

  const noBooth = {
    photoBooth: false,
    timeline: {
      musicStart: '6:00 PM',
      musicEnd: '12:00 AM',
      photoBoothStart: '4:00 PM',
      photoBoothEnd: '1:00 AM',
    },
  }
  api.brochureApplyBoothWindow_(noBooth)
  assert.equal(noBooth.timeline.photoBoothStart, '4:00 PM')

  const legacyTimeline = { photoBooth: true, timeline: 'Ceremony 4:30, booth later' }
  api.brochureApplyBoothWindow_(legacyTimeline)
  assert.equal(legacyTimeline.timeline, 'Ceremony 4:30, booth later')
})

test('server clamps out-of-window booth times and updates overtime from the resulting hours', () => {
  const api = loadApi()
  const body = {
    photoBooth: true,
    photoBoothExtraHour: true,
    photoBoothExtraHours: 1,
    photoBoothExtraHourPrice: 250,
    estimateTotal: 5250,
    retainer: 2000,
    timeline: {
      musicStart: '6:00 PM',
      musicEnd: '12:00 AM',
      photoBoothStart: '5:00 PM',
      photoBoothEnd: '1:00 AM',
    },
  }
  api.brochureApplyBoothWindow_(body)
  assert.equal(body.timeline.photoBoothStart, '6:00 PM')
  assert.equal(body.timeline.photoBoothEnd, '12:00 AM')
  assert.equal(body.photoBoothExtraHours, 1)
  assert.equal(body.photoBoothExtraHourPrice, 250)
  assert.equal(body.estimateTotal, 5250)

  const shortened = {
    photoBooth: true,
    photoBoothExtraHour: true,
    photoBoothExtraHours: 1,
    photoBoothExtraHourPrice: 250,
    estimateTotal: 5250,
    retainer: 2000,
    timeline: {
      musicStart: '6:00 PM',
      musicEnd: '10:00 PM',
      photoBoothStart: '6:00 PM',
      photoBoothEnd: '11:00 PM',
    },
  }
  api.brochureApplyBoothWindow_(shortened)
  assert.equal(shortened.timeline.photoBoothStart, '6:00 PM')
  assert.equal(shortened.timeline.photoBoothEnd, '10:00 PM')
  assert.equal(shortened.photoBoothExtraHours, 0)
  assert.equal(shortened.photoBoothExtraHour, false)
  assert.equal(shortened.photoBoothExtraHourPrice, 0)
  assert.equal(shortened.estimateTotal, 5000)
  assert.equal(shortened.retainer, 2000)
})
