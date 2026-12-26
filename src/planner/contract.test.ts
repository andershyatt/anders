import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePlannerLoad } from './api.ts'
import { plannerFixture } from './fixtures.ts'
import { contractIsSigned, contractStatusCopy, contractStatusOf, parsePlannerContract, safeContractUrl } from './contract.ts'

test('contract urls stay http(s) and other text is hidden', () => {
  assert.equal(safeContractUrl('https://example.com/contracts/jordan-sam'), 'https://example.com/contracts/jordan-sam')
  assert.equal(safeContractUrl('example.com/contracts/jordan-sam'), 'https://example.com/contracts/jordan-sam')
  assert.equal(safeContractUrl('javascript:alert(1)'), '')
  assert.equal(safeContractUrl('see email'), '')
})

test('contract status prefers signed, then a link, then pending', () => {
  assert.equal(contractStatusOf(true, ''), 'signed')
  assert.equal(contractStatusOf(false, 'https://example.com/c'), 'ready')
  assert.equal(contractStatusOf(false, ''), 'pending')
  assert.equal(contractStatusCopy('signed'), 'Signed')
  assert.equal(contractStatusCopy('ready'), 'Ready')
  assert.equal(contractStatusCopy('pending'), 'Pending')
})

test('planner load keeps one couple contract and drops unsafe links', () => {
  const parsed = parsePlannerLoad({
    ok: true,
    couple: { names: 'Jordan & Sam', date: '2027-05-15', venue: 'The Example Barn' },
    fields: {},
    contract: { status: 'signed', signed: true, link: 'https://example.com/contracts/jordan-sam' },
    payment: { total: '3200', retainer: '1000', balance: '2200', retainerPaid: true, balancePaid: false },
  })
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.couple.names, 'Jordan & Sam')
  assert.equal(parsed.contract?.status, 'signed')
  assert.equal(parsed.contract?.link, 'https://example.com/contracts/jordan-sam')
  assert.equal(JSON.stringify(parsed).includes('Avery Chen'), false)

  const unsafe = parsePlannerContract({ status: 'ready', signed: false, link: 'javascript:alert(1)' })
  assert.equal(unsafe?.link, '')
})

test('older planner loads without a contract stay valid', () => {
  const parsed = parsePlannerLoad({
    ok: true,
    couple: { names: 'Jordan & Sam' },
    fields: {},
  })
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.contract, null)
})

test('signed contracts unlock retainer checkout once the task or status is signed', () => {
  assert.equal(contractIsSigned({ status: 'signed', signed: true, link: '' }), true)
  assert.equal(contractIsSigned({ status: 'ready', signed: false, link: 'https://example.com/c' }), false)
  assert.equal(contractIsSigned(null), false)
})

test('example planner fixtures include a contract and stay on fake names', () => {
  const wedding = plannerFixture('wedding')
  const party = plannerFixture('party')
  const corporate = plannerFixture('corporate')
  assert.equal(wedding.couple.names, 'Avery Collins & Jordan Hale')
  assert.equal(party.couple.names, 'Avery Chen')
  assert.equal(corporate.couple.names, 'Northwind')
  assert.equal(wedding.contract?.link.startsWith('https://example.com/'), true)
  assert.equal(wedding.contract?.status, 'signed')
  assert.equal(corporate.contract?.status, 'ready')
  assert.equal(party.contract?.status, 'pending')
})
