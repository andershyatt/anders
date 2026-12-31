import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parsePlannerLoad } from './api.ts'
import { plannerLoadCanPaint } from './loadReady.ts'
import { plannerTeamLines, plannerTeamText } from './team.ts'

test('planner team keeps names and roles and drops pay lines', () => {
  assert.deepEqual(plannerTeamLines('Anders Hyatt (DJ and emcee)\nBen Solis\nPhoto booth attendant'), [
    'Anders Hyatt (DJ and emcee)',
    'Ben Solis',
    'Photo booth attendant',
  ])
  assert.deepEqual(plannerTeamLines('Anders\nBen\nPhoto booth attendant\nPay: $150\nPaid: yes'), [
    'Anders',
    'Ben',
    'Photo booth attendant',
  ])
})

test('planner team prefers the shared Team text over an empty booked field', () => {
  assert.equal(
    plannerTeamText({
      team: 'Anders\nBen\nPhoto booth attendant',
      booked: '',
      fieldBooked: '',
    }),
    'Anders\nBen\nPhoto booth attendant',
  )
  assert.equal(plannerTeamText({ booked: 'Anders Hyatt\nBen Solis' }), 'Anders Hyatt\nBen Solis')
})

test('planner load reads a shared team even when booked is blank', () => {
  const parsed = parsePlannerLoad({
    ok: true,
    couple: { names: 'Test & Jordan', date: '2027-05-01', venue: "Terrain at Styer's" },
    fields: { 'Who did you book?': '' },
    basics: {
      names: 'Test & Jordan',
      eventType: 'Wedding',
      date: '2027-05-01',
      venue: "Terrain at Styer's",
      venueAddress: '',
      startTime: '',
      length: '',
      guestCount: '',
      booked: '',
    },
    team: 'Anders\nBen\nPhoto booth attendant',
    payment: { total: '5000', retainer: '2000', balance: '3000', retainerPaid: true, balancePaid: false },
    contract: { status: 'signed', signed: true, link: 'https://example.com/contracts/test-jordan' },
    bookingStatus: 'Booked',
  })
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.team, 'Anders\nBen\nPhoto booth attendant')
  assert.equal(plannerLoadCanPaint(parsed), true)
})

test('a booked cache can paint, and a stale Not booked cache with retainer paid still paints as booked', () => {
  const booked = parsePlannerLoad({
    ok: true,
    couple: { names: 'Test & Jordan' },
    fields: {},
    payment: { total: '5000', retainer: '2000', balance: '3000', retainerPaid: true, balancePaid: false },
    contract: { status: 'signed', signed: true, link: 'https://example.com/contracts/test-jordan' },
    bookingStatus: 'Booked',
  })
  const stale = parsePlannerLoad({
    ok: true,
    couple: { names: 'Test & Jordan' },
    fields: {},
    payment: { total: '5000', retainer: '2000', balance: '3000', retainerPaid: true, balancePaid: false },
    contract: { status: 'signed', signed: true, link: 'https://example.com/contracts/test-jordan' },
    bookingStatus: 'Not booked',
  })
  assert.equal(booked?.ok, true)
  assert.equal(stale?.ok, true)
  if (!booked?.ok || !stale?.ok) return
  assert.equal(plannerLoadCanPaint(booked), true)
  assert.equal(plannerLoadCanPaint(stale), true)
})

test('a cache payload without contract or payment cannot paint yet', () => {
  const parsed = parsePlannerLoad({
    ok: true,
    couple: { names: 'Test & Jordan' },
    fields: {},
  })
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.contract, null)
  assert.equal(parsed.payment, null)
  assert.equal(plannerLoadCanPaint(parsed), false)
})
