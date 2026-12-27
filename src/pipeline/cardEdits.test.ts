import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cardHasUnsavedChanges,
  cardSaveDisabled,
  cardSaveErrorText,
  cardSaveLabel,
  cardSavePatch,
  cardWarnsOnLeave,
  deferredEdits,
  hasEdits,
  rebaseLocalCard,
} from './cardEdits.ts'
import { BOOKING_TASKS, toggleBookingTask } from './gig.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'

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
    partnerFullName: '',
    clientFullName: '',
    ...partial,
  }
}

test('deferred save trims stored text but does not decide what the input shows', () => {
  const saved = couple({ partnerFullName: 'Jordan' })
  const typed = couple({ partnerFullName: 'Jordan Hale ' })
  assert.equal(deferredEdits(saved, typed).partnerFullName, 'Jordan Hale')
  assert.equal(typed.partnerFullName, 'Jordan Hale ')
})

test('rebase keeps a typed partner name when the sheet only changed another field', () => {
  const saved = couple({ partnerFullName: '', venue: 'The Example Barn' })
  const local = couple({ partnerFullName: 'Jordan Hale', venue: 'The Example Barn' })
  const latest = couple({ partnerFullName: '', venue: 'New Barn' })
  const rebased = rebaseLocalCard(saved, local, latest)
  assert.equal(rebased.conflict, false)
  assert.equal(rebased.couple.partnerFullName, 'Jordan Hale')
  assert.equal(rebased.couple.venue, 'New Barn')
})

test('rebase merges independent booking-task checks from the sheet and the card', () => {
  const first = BOOKING_TASKS[0]
  const second = BOOKING_TASKS[7]
  const saved = couple({ bookingTasks: {} })
  const local = couple({ bookingTasks: { [second]: true } })
  const latest = couple({ bookingTasks: { [first]: true } })
  const rebased = rebaseLocalCard(saved, local, latest)
  assert.equal(rebased.conflict, false)
  assert.equal(rebased.couple.bookingTasks[first], true)
  assert.equal(rebased.couple.bookingTasks[second], true)
})

test('rebase keeps the card uncheck when the sheet still has the old task value', () => {
  const task = BOOKING_TASKS[7]
  const saved = couple({ bookingTasks: { [task]: true } })
  const local = couple({ bookingTasks: { [task]: false } })
  const latest = couple({ bookingTasks: { [task]: true } })
  const rebased = rebaseLocalCard(saved, local, latest)
  assert.equal(rebased.conflict, false)
  assert.equal(rebased.couple.bookingTasks[task], false)
})

test('rebase conflicts when the sheet changed the same text field to a different value', () => {
  const saved = couple({ partnerFullName: 'Jordan' })
  const local = couple({ partnerFullName: 'Jordan Hale' })
  const latest = couple({ partnerFullName: 'Sam Hale' })
  const rebased = rebaseLocalCard(saved, local, latest)
  assert.equal(rebased.conflict, true)
})

test('Saved ✓ never appears next to a conflict warning', () => {
  assert.equal(cardSaveLabel('saved', false, true), 'Save')
  assert.equal(cardSaveLabel('saved', false, false), 'Saved ✓')
  assert.equal(cardSaveLabel('saving', true, false), 'Saving…')
})

test('booking-task checks count as unsaved even when deferred text is clean', () => {
  const saved = couple()
  const current = couple({
    bookingTasks: toggleBookingTask(
      toggleBookingTask(toggleBookingTask({}, BOOKING_TASKS[0], true), BOOKING_TASKS[1], true),
      BOOKING_TASKS[2],
      true,
    ),
  })
  assert.equal(hasEdits(deferredEdits(saved, current)), false)
  assert.equal(cardHasUnsavedChanges(saved, current), true)
  assert.equal(cardWarnsOnLeave(true), true)
  assert.equal(cardSaveDisabled({ readOnly: false, unsaved: true, saving: false }), false)
  assert.equal(cardSaveDisabled({ readOnly: false, unsaved: true, saving: true }), true)
  assert.equal(cardSaveLabel('saving', true, false), 'Saving…')
  assert.equal(cardSavePatch(saved, current).bookingTasks?.[BOOKING_TASKS[0]], true)
  assert.equal(cardSavePatch(saved, current).bookingTasks?.[BOOKING_TASKS[2]], true)
})

test('save error text keeps the timeout and tells the user to tap Save', () => {
  assert.equal(
    cardSaveErrorText(new Error('The planner service timed out.')),
    'The planner service timed out. Tap Save to retry.',
  )
  assert.equal(cardSaveErrorText(new Error('Failed to fetch')), 'Failed to fetch. Tap Save to retry.')
  assert.equal(
    cardSaveErrorText(null),
    'Could not save. Tap Save to retry.',
  )
})
