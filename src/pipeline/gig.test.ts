import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  attendantInformedFor,
  attendantPayFor,
  teamPayWithAttendantInformed,
  basicInfoSummary,
  danceRows,
  otherDetailRows,
  otherDetailSummary,
  paysForTeam,
  teamPayPeople,
  teamSummary,
} from './gig.ts'
import type { PipelineCouple } from './types.ts'

function couple(fields: Record<string, string>): PipelineCouple {
  return {
    token: 'test',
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
    attendant: { name: '', pay: '', paid: false },
    pskPaid: false,
    bookingTasks: {},
    fields,
  }
}

test('basic info counts wedding full names and does not count a hidden party or corporate full name', () => {
  const wedding = {
    ...couple({}),
    clientFullName: 'Avery Collins',
    partnerFullName: 'Jordan Hale',
    venueAddress: '100 Example Road',
    leadSource: 'Website',
  }
  assert.equal(basicInfoSummary(wedding), '10 of 10 filled')

  const corporate = {
    ...couple({}),
    gigType: 'Corporate' as const,
    eventType: 'Corporate Event',
    names: 'Jackie Trullinger',
    clientFullName: '',
    moreInfo: 'Holiday dinner',
    venueAddress: '138 Lancaster Ave',
    leadSource: 'Terrain',
  }
  assert.equal(basicInfoSummary(corporate), '9 of 9 filled')

  const party = {
    ...corporate,
    gigType: 'Party' as const,
    eventType: 'Party',
    names: 'Avery Chen',
    moreInfo: '40th birthday',
  }
  assert.equal(basicInfoSummary(party), '9 of 9 filled')
})

test('photo booth attendant role lines get one pay row, and musicians stay single rows', () => {
  const team = [
    'Anders Hyatt (Guitar, vocals, DJ, emcee)',
    'Ben Rogers (Violin, vocals, DJ)',
    'Angella Irwin (Percussion, vocals)',
    'Photo booth attendant:',
  ].join('\n')
  const saved = {
    'Anders Hyatt': { pay: '', added: false, paid: false },
    'Ben Rogers': { pay: '550', added: true, paid: false },
    'Angella Irwin': { pay: '500', added: true, paid: false },
    'Photo booth attendant:': { pay: '150', added: false, paid: true },
  }
  const people = teamPayPeople(team, saved, 'Casey')
  assert.deepEqual(
    people.map(([name]) => name),
    ['Ben Rogers', 'Angella Irwin'],
  )
  assert.equal(people.filter(([name]) => /booth|attendant/i.test(name)).length, 0)
  assert.deepEqual(paysForTeam(team, saved)['Ben Rogers'], { pay: '550', added: true, paid: false })
  assert.equal(teamSummary(team, 'Casey'), 'Anders, Ben, Angella, attendant')
})

test('a named attendant listed on the team does not also get a musician pay row', () => {
  const team = 'Anders Hyatt (DJ and emcee)\nBen Solis\nRiley Chen'
  const saved = {
    'Ben Solis': { pay: '300', added: false, paid: false },
    'Riley Chen': { pay: '200', added: true, paid: true },
  }
  assert.deepEqual(
    teamPayPeople(team, saved, 'Riley Chen').map(([name]) => name),
    ['Ben Solis'],
  )
  assert.deepEqual(
    teamPayPeople(team, saved, '').map(([name]) => name),
    ['Ben Solis', 'Riley Chen'],
  )
})

test('blank attendant pay still shows a value saved on the old Team pay role key', () => {
  const filled = attendantPayFor(
    { name: '', pay: '', paid: false },
    { 'Photo booth attendant:': { pay: '175', added: false, paid: true } },
  )
  assert.deepEqual(filled, { name: '', pay: '175', paid: true })
  const kept = attendantPayFor(
    { name: 'Casey', pay: '0', paid: false },
    { 'Photo booth attendant': { pay: '175', added: false, paid: true } },
  )
  assert.deepEqual(kept, { name: 'Casey', pay: '0', paid: true })
})

test('attendant Informed still reads and writes the Team pay added flag', () => {
  const team = 'Anders Hyatt (Guitar, vocals, DJ, emcee)\nBen Rogers (Violin, vocals, DJ)\nPhoto booth attendant:'
  const saved = {
    'Ben Rogers': { pay: '550', added: true, paid: false },
    'Photo booth attendant:': { pay: '150', added: true, paid: false },
  }
  assert.equal(attendantInformedFor(team, saved, ''), true)
  assert.equal(attendantInformedFor(team, { ...saved, 'Photo booth attendant:': { pay: '150', added: false, paid: false } }, ''), false)
  const next = teamPayWithAttendantInformed(team, saved, '', false)
  assert.deepEqual(next['Photo booth attendant:'], { pay: '150', added: false, paid: false })
  assert.deepEqual(next['Ben Rogers'], { pay: '550', added: true, paid: false })
  assert.equal(
    attendantInformedFor('Anders Hyatt\nRiley Chen', { 'Riley Chen': { pay: '200', added: true, paid: true } }, 'Riley Chen'),
    true,
  )
})

test('attendant pay row keeps the Photo booth attendant label, Name field, one pay field, Informed, and Paid', () => {
  const notebook = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'GigNotebook.tsx'), 'utf8')
  const start = notebook.indexOf('{couple.services.photobooth && (\n          <div className="pipeline-pay">')
  const end = notebook.indexOf('{couple.leadSource === PSK_LEAD_SOURCE && (', start)
  assert.ok(start >= 0 && end > start)
  const attendantRow = notebook.slice(start, end)
  assert.match(attendantRow, /<span>Photo booth attendant<\/span>/)
  assert.match(attendantRow, /placeholder="Name"/)
  assert.doesNotMatch(attendantRow, /placeholder="Attendant name"/)
  assert.equal((attendantRow.match(/aria-label="Attendant pay"/g) ?? []).length, 1)
  assert.equal((attendantRow.match(/label="Informed"/g) ?? []).length, 1)
  assert.equal((attendantRow.match(/label="Paid"/g) ?? []).length, 1)
})

test('pipeline special dances hide last dance length unless the couple said Yes', () => {
  const declined = couple({
    'Private last dance wanted': 'No',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Full',
    'Private last dance notes': 'Photographer stays.',
  })
  assert.deepEqual(danceRows(declined), [])
  assert.deepEqual(
    otherDetailRows(declined.fields ?? {}, 'Wedding').map((row) => row.label),
    ['Private last dance wanted'],
  )

  const accepted = couple({
    'Private last dance wanted': 'Yes',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Full',
  })
  assert.equal(danceRows(accepted)[0]?.moment, 'Private last dance')
  assert.equal(danceRows(accepted)[0]?.length, '')
  assert.equal(
    otherDetailRows(accepted.fields ?? {}, 'Wedding').some((row) => row.label === 'Private last dance format'),
    false,
  )
})

test('other details keep leftover planner answers and count additional notes', () => {
  const wedding = couple({
    Notes: 'Please keep cocktail hour acoustic.',
    Photographer: 'Northlight Photo',
    Timeline: '4:00 Ceremony',
  })
  assert.deepEqual(otherDetailRows(wedding.fields ?? {}, 'Wedding'), [{ label: 'Photographer', value: 'Northlight Photo' }])
  assert.equal(otherDetailSummary(wedding), '2 filled')
  assert.equal(otherDetailSummary(couple({ Notes: 'Only notes' })), '1 filled')
  assert.equal(otherDetailSummary(couple({})), 'Empty')
})
