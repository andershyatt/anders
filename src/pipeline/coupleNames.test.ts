import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  commitCoupleNames,
  coupleFirstNames,
  coupleNamesInputValue,
  firstNameOf,
  partnerFullNameInput,
  partnerFullNameOf,
  pipelineDisplayNames,
} from './coupleNames.ts'

test('first names keep the existing ampersand style', () => {
  assert.equal(coupleFirstNames('Sara & Neal'), 'Sara & Neal')
  assert.equal(coupleFirstNames('Avery Collins & Jordan Hale'), 'Avery & Jordan')
  assert.equal(coupleFirstNames('Avery Collins and Jordan Hale'), 'Avery & Jordan')
  assert.equal(firstNameOf('Avery Collins'), 'Avery')
})

test('wedding pipeline display uses first names and party names stay intact', () => {
  assert.equal(pipelineDisplayNames('Wedding', 'Avery Collins & Jordan Hale'), 'Avery & Jordan')
  assert.equal(pipelineDisplayNames('Party', 'Avery Chen'), 'Avery Chen')
  assert.equal(pipelineDisplayNames('Corporate', 'Northwind Traders'), 'Northwind Traders')
})

test('partner full name falls back to the older Partner name column', () => {
  assert.equal(partnerFullNameOf({ partnerFullName: 'Jordan Hale', partnerName: 'Jordan' }), 'Jordan Hale')
  assert.equal(partnerFullNameOf({ partnerFullName: '', partnerName: 'Jordan Hale' }), 'Jordan Hale')
})

test('partner full name input keeps spaces while typing', () => {
  assert.equal(partnerFullNameInput({ partnerFullName: 'Jordan ', partnerName: 'Jordan ' }), 'Jordan ')
  assert.equal(partnerFullNameInput({ partnerFullName: 'Jordan Hale', partnerName: 'Jordan Hale' }), 'Jordan Hale')
  assert.equal(partnerFullNameInput({ partnerFullName: '', partnerName: 'Jordan Hale' }), 'Jordan Hale')
})

test('Couple names stay editable while typing and normalize after the edit', () => {
  assert.equal(coupleNamesInputValue('Avery & Jordan', 'Avery '), 'Avery ')
  assert.equal(coupleNamesInputValue('Avery & Jordan', 'Avery & '), 'Avery & ')
  assert.equal(coupleNamesInputValue('Avery Collins & Jordan Hale', null), 'Avery & Jordan')
  assert.equal(commitCoupleNames('Avery & Jordan '), 'Avery & Jordan')
  assert.equal(commitCoupleNames('Avery Collins & Jordan Hale'), 'Avery & Jordan')
})
