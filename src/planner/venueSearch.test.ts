import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isPrivateResidenceMatch,
  isPrivateResidenceQuery,
  PRIVATE_RESIDENCE_ID,
  PRIVATE_RESIDENCE_NAME,
  withPrivateResidenceOption,
  type VenueMatch,
} from './privateResidence.ts'

const barn: VenueMatch = {
  id: 'barn',
  name: 'The Example Barn',
  address: '100 Example Road',
  source: 'photon',
}

test('private residence query matches prefixes and the full name', () => {
  assert.equal(isPrivateResidenceQuery('priv'), true)
  assert.equal(isPrivateResidenceQuery('PRIV'), true)
  assert.equal(isPrivateResidenceQuery('Private'), true)
  assert.equal(isPrivateResidenceQuery('private residence'), true)
  assert.equal(isPrivateResidenceQuery('  Private Residence  '), true)
  assert.equal(isPrivateResidenceQuery('private residence, yardley'), true)
  assert.equal(isPrivateResidenceQuery('pr'), false)
  assert.equal(isPrivateResidenceQuery('barn'), false)
  assert.equal(isPrivateResidenceQuery('residence'), false)
})

test('private residence option is prepended without dropping place results', () => {
  const matches = withPrivateResidenceOption('priv', [barn])
  assert.equal(matches[0]?.id, PRIVATE_RESIDENCE_ID)
  assert.equal(matches[0]?.name, PRIVATE_RESIDENCE_NAME)
  assert.equal(matches[0]?.address, '')
  assert.equal(matches[1]?.id, 'barn')
  assert.equal(isPrivateResidenceMatch(matches[0]!), true)
  assert.deepEqual(withPrivateResidenceOption('barn', [barn]), [barn])
})
