import assert from 'node:assert/strict'
import { test } from 'node:test'
import { barePayName, canonicalPayMap, payForName, payKey } from './payKey.ts'

const full = 'Ryann Lynch (violin, vocals) (booked 5-7 PM)'

test('pay key strips trailing parentheticals and ignores case', () => {
  assert.equal(barePayName(full), 'Ryann Lynch')
  assert.equal(barePayName('  Ryann Lynch  '), 'Ryann Lynch')
  assert.equal(payKey(full), 'ryann lynch')
  assert.equal(payKey('ryann lynch'), payKey('Ryann Lynch (Violin)'))
})

test('pay lookup matches a bare name or a full Team line', () => {
  const row = { pay: '200', added: true, paid: false }
  assert.deepEqual(payForName({ [full]: row }, 'Ryann Lynch'), row)
  assert.deepEqual(payForName({ 'Ryann Lynch': row }, full), row)
  assert.deepEqual(payForName({ 'ryann lynch': row }, 'Ryann Lynch'), row)
  assert.deepEqual(payForName({}, 'Ryann Lynch'), { pay: '', added: false, paid: false })
})

test('writing uses the bare name and drops the old full-line key', () => {
  const next = canonicalPayMap({
    [full]: { pay: '200', added: false, paid: false },
    'Ryann Lynch': { pay: '250', added: true, paid: false },
    'Other Person (guitar)': { pay: '100', added: false, paid: true },
  })
  assert.deepEqual(Object.keys(next).sort(), ['Other Person', 'Ryann Lynch'])
  assert.deepEqual(next['Ryann Lynch'], { pay: '250', added: true, paid: false })
  assert.deepEqual(next['Other Person'], { pay: '100', added: false, paid: true })
})
