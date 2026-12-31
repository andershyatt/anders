import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePlannerLoad } from './api.ts'
import { plannerFixture } from './fixtures.ts'
import { readPlannerCache, writePlannerCache } from './loadCache.ts'
import { isPlannerTestCouple, plannerOnlinePayVisible } from './paymentsEnabled.ts'
import type { PlannerLoadSuccess } from './api.ts'

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
    removeItem(key: string) {
      store.delete(key)
    },
  }
}

test('real couples hide planner pay buttons unless the load flag is true', () => {
  assert.equal(isPlannerTestCouple('al-kat-0303'), false)
  assert.equal(plannerOnlinePayVisible('al-kat-0303', undefined), false)
  assert.equal(plannerOnlinePayVisible('al-kat-0303', false), false)
  assert.equal(plannerOnlinePayVisible('al-kat-0303', true), true)
  assert.equal(plannerOnlinePayVisible('', false), false)
})

test('test- couple tokens still see planner pay buttons while the switch is off', () => {
  assert.equal(isPlannerTestCouple('test-jordan-0501'), true)
  assert.equal(plannerOnlinePayVisible('test-jordan-0501', false), true)
  assert.equal(plannerOnlinePayVisible('test-jordan-0501', undefined), true)
  assert.equal(plannerOnlinePayVisible(' test-jordan-0501 ', false), true)
})

test('planner load defaults a missing payments flag to false', () => {
  const parsed = parsePlannerLoad({
    ok: true,
    couple: { names: 'Jordan & Sam' },
    fields: {},
  })
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.plannerPaymentsEnabled, false)

  const enabled = parsePlannerLoad({
    ok: true,
    couple: { names: 'Jordan & Sam' },
    fields: {},
    plannerPaymentsEnabled: true,
  })
  assert.equal(enabled?.ok, true)
  if (!enabled?.ok) return
  assert.equal(enabled.plannerPaymentsEnabled, true)
})

test('cached first paint keeps the payments flag so a real couple never flashes the button', () => {
  const local = memoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
  const cached: PlannerLoadSuccess = {
    ...plannerFixture('wedding'),
    plannerPaymentsEnabled: false,
  }
  writePlannerCache('al-kat-0303', cached)
  const read = readPlannerCache('al-kat-0303')
  assert.equal(read?.plannerPaymentsEnabled, false)
  assert.equal(plannerOnlinePayVisible('al-kat-0303', read?.plannerPaymentsEnabled), false)

  writePlannerCache('test-jordan-0501', { ...cached, plannerPaymentsEnabled: false })
  const testRead = readPlannerCache('test-jordan-0501')
  assert.equal(plannerOnlinePayVisible('test-jordan-0501', testRead?.plannerPaymentsEnabled), true)
})

test('wedding fixture stays a real-couple preview unless a test- token is present', () => {
  const fixture = plannerFixture('wedding')
  assert.equal(fixture.plannerPaymentsEnabled, false)
  assert.equal(plannerOnlinePayVisible('', fixture.plannerPaymentsEnabled), false)
  assert.equal(plannerOnlinePayVisible('test-jordan-0501', fixture.plannerPaymentsEnabled), true)
})
