import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  coupleFacingStatus,
  coupleLabel,
  leadCardLines,
  leadStageOf,
  LEAD_STAGES,
  nextLeadStage,
  nextStepFor,
  showsBrochureLink,
} from './leadStage.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'

function couple(partial: Partial<PipelineCouple> = {}): PipelineCouple {
  return {
    token: 'lead',
    names: 'Jordan',
    partnerName: 'Sam',
    date: '2027-06-12',
    venue: 'HollyHedge Estate',
    venueAddress: '',
    eventType: 'Wedding',
    gigType: 'Wedding',
    moreInfo: '',
    leadSource: 'The Knot',
    lockDays: '7',
    contractLink: '',
    dateBooked: '',
    clientEmail: 'jordan@example.com',
    clientPhone: '',
    startTime: '',
    length: '',
    guestCount: '120',
    services: { live: true, dj: true, photobooth: false },
    team: '',
    privateNotes: '',
    bookingStatus: 'Inquiry',
    genderNeutral: false,
    knownVenue: true,
    photo: '',
    totalFee: '',
    totalPaid: false,
    retainer: '1500',
    retainerPaid: false,
    balance: '',
    balancePaid: false,
    teamPay: {},
    boothStart: '',
    boothEnd: '',
    attendant: { ...EMPTY_ATTENDANT },
    pskPaid: false,
    bookingTasks: {},
    stageDate: '2026-12-18',
    archiveReason: '',
    ...partial,
  }
}

test('legacy Pipeline statuses map onto the approved stages', () => {
  assert.equal(leadStageOf('Booked'), 'Booked')
  assert.equal(leadStageOf('Completed'), 'Completed')
  assert.equal(leadStageOf('Not booked'), 'Inquiry')
  assert.equal(leadStageOf('Not yet booked'), 'Inquiry')
  assert.equal(leadStageOf('Brochure sent'), 'Brochure sent')
  assert.equal(leadStageOf('Brochure submitted'), 'Brochure submitted')
  assert.equal(leadStageOf('Archive'), 'Archive')
})

test('lead stages keep Brochure submitted between Brochure sent and Contract sent', () => {
  assert.deepEqual([...LEAD_STAGES], [
    'Inquiry',
    'Follow up',
    'Brochure sent',
    'Brochure submitted',
    'Contract sent',
    'Booked',
    'Completed',
    'Archive',
  ])
})

test('couple-facing planner status hides lead stages', () => {
  assert.equal(coupleFacingStatus('Inquiry'), 'Not booked')
  assert.equal(coupleFacingStatus('Brochure submitted'), 'Not booked')
  assert.equal(coupleFacingStatus('Contract sent'), 'Not booked')
  assert.equal(coupleFacingStatus('Archive'), 'Not booked')
  assert.equal(coupleFacingStatus('Booked'), 'Booked')
  assert.equal(coupleFacingStatus('Completed'), 'Completed')
})

test('lead cards keep the couple, date context, and next step', () => {
  const inquiry = couple()
  assert.equal(coupleLabel(inquiry), 'Jordan & Sam')
  assert.deepEqual(leadCardLines(inquiry), [
    'Came in from the contact form',
    'Lead source: The Knot',
    'Venue: HollyHedge Estate',
  ])
  assert.equal(nextStepFor('Inquiry'), 'Reply to the inquiry')
  assert.equal(nextLeadStage('Inquiry'), 'Follow up')
  assert.equal(nextLeadStage('Brochure sent'), 'Brochure submitted')
  assert.equal(nextLeadStage('Brochure submitted'), 'Contract sent')
  assert.equal(nextLeadStage('Contract sent'), 'Booked')
  assert.equal(nextLeadStage('Completed'), null)
  assert.equal(nextStepFor('Brochure submitted'), 'Review selections and send the contract')
  assert.equal(showsBrochureLink('Inquiry'), true)
  assert.equal(showsBrochureLink('Brochure submitted'), true)
  assert.equal(showsBrochureLink('Contract sent'), false)
})

test('brochure submitted cards show the stage day and package', () => {
  const submitted = couple({
    bookingStatus: 'Brochure submitted',
    stageDate: '2026-12-22',
    guestCount: '120',
  })
  assert.deepEqual(leadCardLines(submitted), [
    'Brochure submitted Dec 22',
    'Package: Live & DJ',
    'Guests: about 120',
  ])
})

test('booked cards show the contract balance due date', () => {
  const booked = couple({
    bookingStatus: 'Booked',
    date: '2027-05-15',
    eventType: 'Wedding',
    retainerPaid: true,
    balancePaid: false,
    balanceDueDate: '2027-04-15',
    bookingTasks: { 'Contract signed & linked to card': true },
    contractLink: 'https://example.com/contracts/jordan-sam',
  })
  assert.deepEqual(leadCardLines(booked), [
    'Contract signed',
    'Retainer paid',
    'Balance due Thursday, April 15, 2027',
  ])
})

test('archive cards stay out of the active pipeline copy', () => {
  const archived = couple({
    names: 'Drew & Cameron',
    partnerName: '',
    bookingStatus: 'Archive',
    archiveReason: 'chose another musician',
    date: '2027-05-08',
  })
  assert.deepEqual(leadCardLines(archived), ['Not booked', 'Reason: chose another musician'])
  assert.equal(nextStepFor('Archive'), 'Kept out of the active pipeline')
})
