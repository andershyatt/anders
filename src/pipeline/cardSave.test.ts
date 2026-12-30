import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cardHasUnsavedChanges,
  cardSaveDisabled,
  cardSaveErrorText,
  cardSavePatch,
  cardWarnsOnLeave,
  deferredEdits,
  hasEdits,
  withBase,
} from './cardEdits.ts'
import {
  TASK_SAVE_COALESCE_MS,
  createSaveChain,
  createTaskSaveScheduler,
  isBookingTasksOnlyPatch,
  persistCardPatch,
} from './cardSave.ts'
import { BOOKING_TASKS, normalizeBookingTasks, toggleBookingTask } from './gig.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'
import type { NotebookPatch } from './api.ts'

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
    leadSource: '',
    lockDays: '7',
    contractLink: '',
    dateBooked: '',
    clientEmail: '',
    clientPhone: '',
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
    lockOverride: '',
    ...partial,
  }
}

function sameTasks(current: Record<string, boolean>, base: unknown): boolean {
  const left = normalizeBookingTasks(current)
  const right = normalizeBookingTasks(base && typeof base === 'object' ? (base as Record<string, boolean>) : {})
  const names = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const name of names) {
    if (!!left[name] !== !!right[name]) return false
  }
  return true
}

function sameServices(current: PipelineCouple['services'], base: unknown): boolean {
  const now = current
  const then = base && typeof base === 'object' ? (base as Record<string, boolean>) : {}
  for (const key of Object.keys(then)) {
    if (!!now[key as keyof PipelineCouple['services']] !== !!then[key]) return false
  }
  return true
}

/** Sheet conflict check matching Code.gs saveConflict_ for the fields in this save. */
function sheetConflict(sheet: PipelineCouple, body: NotebookPatch): boolean {
  const base = body.base
  if (!base || typeof base !== 'object') return false
  for (const key of Object.keys(base)) {
    if (key === 'plannerFields') continue
    if (!(key in body) || body[key as keyof NotebookPatch] == null) continue
    if (key === 'bookingTasks') {
      if (!sameTasks(sheet.bookingTasks, base.bookingTasks)) return true
      continue
    }
    if (key === 'services') {
      if (!sameServices(sheet.services, base.services)) return true
      continue
    }
    if (key === 'retainerPaid' || key === 'balancePaid' || key === 'pskPaid' || key === 'totalPaid') {
      if (!!sheet[key] !== !!base[key]) return true
      continue
    }
    const now = sheet[key as keyof PipelineCouple]
    if (String(now ?? '') !== String(base[key] ?? '')) return true
  }
  return false
}

function applySheetPatch(sheet: PipelineCouple, body: NotebookPatch): PipelineCouple {
  return {
    ...sheet,
    bookingStatus: body.bookingStatus ?? sheet.bookingStatus,
    lockOverride: body.lockOverride ?? sheet.lockOverride,
    retainerPaid: body.retainerPaid ?? sheet.retainerPaid,
    balancePaid: body.balancePaid ?? sheet.balancePaid,
    pskPaid: body.pskPaid ?? sheet.pskPaid,
    bookingTasks: body.bookingTasks ?? sheet.bookingTasks,
    services: body.services
      ? {
          live: body.services.live ?? sheet.services.live,
          dj: body.services.dj ?? sheet.services.dj,
          photobooth: body.services.photobooth ?? sheet.services.photobooth,
        }
      : sheet.services,
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

test('rapid booking-task checkbox saves from the same card all persist', async () => {
  let sheet = couple()
  let saved = couple()
  const enqueue = createSaveChain()
  const tasks = BOOKING_TASKS.slice(0, 3)
  let localTasks = {}

  const send = async (body: NotebookPatch) => {
    await delay(25)
    if (sheetConflict(sheet, body)) return { conflict: true }
    sheet = applySheetPatch(sheet, body)
    return { conflict: false }
  }

  const pending = tasks.map((task) => {
    localTasks = toggleBookingTask(localTasks, task, true)
    const patch = { bookingTasks: localTasks }
    return enqueue(() =>
      persistCardPatch({
        getSaved: () => saved,
        setSaved: (next) => {
          saved = next
        },
        patch,
        send,
      }),
    )
  })

  const results = await Promise.all(pending)
  assert.deepEqual(
    results.map((result) => result.conflict),
    [false, false, false],
  )
  for (const task of tasks) {
    assert.equal(sheet.bookingTasks[task], true)
    assert.equal(saved.bookingTasks[task], true)
  }
})

test('overlapping immediate saves on the same card do not conflict with each other', async () => {
  let sheet = couple()
  let saved = couple()
  const enqueue = createSaveChain()

  const send = async (body: NotebookPatch) => {
    await delay(20)
    if (sheetConflict(sheet, body)) return { conflict: true }
    sheet = applySheetPatch(sheet, body)
    return { conflict: false }
  }

  const patches: NotebookPatch[] = [
    { bookingTasks: toggleBookingTask({}, BOOKING_TASKS[0], true) },
    { retainerPaid: true },
    { bookingStatus: 'Inquiry' },
    { lockOverride: 'Unlocked' },
    { services: { live: true, dj: false, photobooth: true } },
    { bookingTasks: toggleBookingTask(toggleBookingTask({}, BOOKING_TASKS[0], true), BOOKING_TASKS[1], true) },
    { balancePaid: true },
  ]

  const results = await Promise.all(
    patches.map((patch) =>
      enqueue(() =>
        persistCardPatch({
          getSaved: () => saved,
          setSaved: (next) => {
            saved = next
          },
          patch,
          send,
        }),
      ),
    ),
  )

  assert.equal(
    results.every((result) => result.conflict === false),
    true,
  )
  assert.equal(sheet.bookingTasks[BOOKING_TASKS[0]], true)
  assert.equal(sheet.bookingTasks[BOOKING_TASKS[1]], true)
  assert.equal(sheet.retainerPaid, true)
  assert.equal(sheet.balancePaid, true)
  assert.equal(sheet.bookingStatus, 'Inquiry')
  assert.equal(sheet.lockOverride, 'Unlocked')
  assert.equal(sheet.services.dj, false)
  assert.equal(sheet.services.photobooth, true)
})

test('a genuine outside sheet change still conflicts', async () => {
  let sheet = couple({ bookingTasks: { [BOOKING_TASKS[0]]: true } })
  let saved = couple()
  const enqueue = createSaveChain()

  const result = await enqueue(() =>
    persistCardPatch({
      getSaved: () => saved,
      setSaved: (next) => {
        saved = next
      },
      patch: { bookingTasks: toggleBookingTask({}, BOOKING_TASKS[1], true) },
      send: async (body) => {
        if (sheetConflict(sheet, body)) return { conflict: true }
        sheet = applySheetPatch(sheet, body)
        return { conflict: false }
      },
    }),
  )

  assert.equal(result.conflict, true)
  assert.equal(sheet.bookingTasks[BOOKING_TASKS[0]], true)
  assert.equal(sheet.bookingTasks[BOOKING_TASKS[1]], undefined)
  assert.deepEqual(saved.bookingTasks, {})
})

test('a stale cached checklist can rebase onto the sheet and keep the new check', async () => {
  const first = BOOKING_TASKS[0]
  const second = BOOKING_TASKS[7]
  const saved = couple({ bookingTasks: {} })
  const local = couple({ bookingTasks: { [second]: true } })
  const sheet = couple({ bookingTasks: { [first]: true } })
  const { rebaseLocalCard, cardSavePatch } = await import('./cardEdits.ts')
  const rebased = rebaseLocalCard(saved, local, sheet)
  assert.equal(rebased.conflict, false)
  const patch = cardSavePatch(sheet, rebased.couple)
  assert.equal(patch.bookingTasks?.[first], true)
  assert.equal(patch.bookingTasks?.[second], true)
})

test('a timed-out booking-task auto-save leaves Save enabled and matching the leave guard', async () => {
  let saved = couple({
    names: 'Sara & Neal',
    date: '2027-02-13',
    retainerPaid: true,
    bookingTasks: Object.fromEntries(BOOKING_TASKS.slice(3).map((task) => [task, true])),
  })
  let local = saved
  const enqueue = createSaveChain()
  const checked = BOOKING_TASKS.slice(0, 3)

  for (const task of checked) {
    local = { ...local, bookingTasks: toggleBookingTask(local.bookingTasks, task, true) }
    await assert.rejects(
      () =>
        enqueue(() =>
          persistCardPatch({
            getSaved: () => saved,
            setSaved: (next) => {
              saved = next
            },
            patch: { bookingTasks: local.bookingTasks },
            send: async () => {
              throw new Error('The planner service timed out.')
            },
          }),
        ),
      /timed out/,
    )
  }

  assert.equal(hasEdits(deferredEdits(saved, local)), false)
  assert.equal(cardHasUnsavedChanges(saved, local), true)
  assert.equal(cardWarnsOnLeave(cardHasUnsavedChanges(saved, local)), true)
  assert.equal(
    cardSaveDisabled({
      readOnly: false,
      unsaved: cardHasUnsavedChanges(saved, local),
      saving: false,
    }),
    false,
  )
  assert.equal(
    cardSaveDisabled({
      readOnly: false,
      unsaved: cardHasUnsavedChanges(saved, local),
      saving: true,
    }),
    true,
  )
  assert.match(cardSaveErrorText(new Error('The planner service timed out.')), /Tap Save to retry/)

  let sheet = saved
  const retry = cardSavePatch(saved, local)
  assert.equal(retry.bookingTasks?.[checked[0]], true)
  assert.equal(retry.bookingTasks?.[checked[1]], true)
  assert.equal(retry.bookingTasks?.[checked[2]], true)
  const result = await enqueue(() =>
    persistCardPatch({
      getSaved: () => saved,
      setSaved: (next) => {
        saved = next
      },
      patch: retry,
      send: async (body) => {
        if (sheetConflict(sheet, body)) return { conflict: true }
        sheet = applySheetPatch(sheet, body)
        return { conflict: false }
      },
    }),
  )

  assert.equal(result.conflict, false)
  for (const task of checked) {
    assert.equal(sheet.bookingTasks[task], true)
    assert.equal(saved.bookingTasks[task], true)
  }
  assert.equal(cardHasUnsavedChanges(saved, local), false)
  assert.equal(cardWarnsOnLeave(cardHasUnsavedChanges(saved, local)), false)
  assert.equal(
    cardSaveDisabled({
      readOnly: false,
      unsaved: cardHasUnsavedChanges(saved, local),
      saving: false,
    }),
    true,
  )
})

test('booking-task patches are recognized so rapid ticks can share one save', () => {
  assert.equal(isBookingTasksOnlyPatch({ bookingTasks: { [BOOKING_TASKS[0]]: true } }), true)
  assert.equal(isBookingTasksOnlyPatch({ bookingTasks: { [BOOKING_TASKS[0]]: true }, retainerPaid: true }), false)
  assert.equal(TASK_SAVE_COALESCE_MS, 300)
})

test('rapid booking-task ticks coalesce into one flush of the latest checklist', async () => {
  const flushes: number[] = []
  const scheduler = createTaskSaveScheduler(20, () => {
    flushes.push(Date.now())
  })
  scheduler.schedule()
  scheduler.schedule()
  scheduler.schedule()
  assert.equal(scheduler.pending(), true)
  await delay(50)
  assert.equal(flushes.length, 1)
  assert.equal(scheduler.pending(), false)
})

test('an overlapping save that skips the queue can treat this card as an outside change', async () => {
  let sheet = couple()
  const first = couple()
  const firstPatch = { bookingTasks: toggleBookingTask({}, BOOKING_TASKS[0], true) }
  const secondPatch = { bookingTasks: toggleBookingTask(firstPatch.bookingTasks, BOOKING_TASKS[1], true) }

  const firstSend = withBase(first, firstPatch)
  const secondSend = withBase(first, secondPatch)
  sheet = applySheetPatch(sheet, firstSend)
  assert.equal(sheetConflict(sheet, secondSend), true)
})
