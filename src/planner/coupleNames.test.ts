import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coupleFirstNames, plannerDisplayNames } from './coupleNames.ts'
import { resolveBasics } from './fields.ts'

test('planner basics keep first names and hide stored full names', () => {
  assert.equal(coupleFirstNames('Avery Collins & Jordan Hale'), 'Avery & Jordan')
  assert.equal(plannerDisplayNames('Wedding', 'Avery Collins & Jordan Hale'), 'Avery & Jordan')
  assert.equal(plannerDisplayNames('Party', 'Avery Chen'), 'Avery Chen')
  const basics = resolveBasics(
    {
      names: 'Avery Collins & Jordan Hale',
      eventType: 'Wedding',
      date: '2027-05-15',
      venue: 'The Example Barn',
      venueAddress: '',
      startTime: '',
      length: '',
      guestCount: '',
      booked: '',
    },
    {},
    { names: 'Avery Collins & Jordan Hale' },
    'Wedding',
  )
  assert.equal(basics.names, 'Avery & Jordan')
  assert.equal(JSON.stringify(basics).includes('Collins'), false)
  assert.equal(JSON.stringify(basics).includes('Hale'), false)
})
