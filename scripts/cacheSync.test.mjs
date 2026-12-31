import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const SECRET = 'cache-secret-test'
const COUPLE_TOKEN = 'tok-cache'

function pad(row, length) {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(name, headers, rows) {
  const sheet = {
    name,
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    getName: () => sheet.name,
    getLastRow: () => (sheet.headers.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.headers.length,
    getRange: (row, column, numRows = 1, numColumns = 1) => ({
      getValues: () => {
        const values = []
        for (let index = 0; index < numRows; index++) {
          const sourceRow = row + index === 1 ? sheet.headers : sheet.rows[row + index - 2] ?? []
          values.push(pad(sourceRow, sheet.headers.length).slice(column - 1, column - 1 + numColumns))
        }
        return values
      },
      getDisplayValues: () => {
        return sheet.getRange(row, column, numRows, numColumns).getValues().map((line) => line.map((cell) => String(cell ?? '')))
      },
      getDisplayValue: () => String(sheet.getRange(row, column, 1, 1).getValues()[0][0] ?? ''),
      getValue: () => sheet.getRange(row, column, 1, 1).getValues()[0][0] ?? '',
      setValues: (values) => {
        values.forEach((line, lineIndex) => {
          const targetRow = row + lineIndex
          line.forEach((cell, cellIndex) => {
            const targetCol = column + cellIndex
            while (sheet.headers.length < targetCol) sheet.headers.push('')
            if (targetRow === 1) sheet.headers[targetCol - 1] = String(cell ?? '')
            else {
              while (sheet.rows.length < targetRow - 1) sheet.rows.push(pad([], sheet.headers.length))
              const current = pad(sheet.rows[targetRow - 2] ?? [], sheet.headers.length)
              current[targetCol - 1] = cell
              sheet.rows[targetRow - 2] = current
            }
          })
        })
      },
      setValue() {},
      setNumberFormat() {
        return this
      },
    }),
  }
  return sheet
}

const COUPLE_HEADERS = [
  'Token',
  'Couple Names',
  'Event Date',
  'Venue',
  'Planner Link',
  'Created',
  'Last Updated',
  'Status',
  'Live music',
  'DJ',
  'Photo booth',
  'Event Type',
  'Venue Address',
  'Start Time',
  'Length of Service',
  'Guest Count',
  'Who did you book?',
  'Known venue',
  'Gender neutral',
  'Booking status',
  'Updated by',
  'Lock override',
  'Private notes',
]

function sampleSheets() {
  return {
    Couples: mockSheet('Couples', COUPLE_HEADERS, [[
      COUPLE_TOKEN,
      'Ada & Ben',
      '2027-06-12',
      'The Barn',
      '',
      '',
      '',
      'active',
      'Yes',
      'No',
      'No',
      'Wedding',
      '',
      '',
      '',
      '',
      '',
      'Yes',
      'No',
      'Inquiry',
      '',
      '',
      '',
    ]]),
    Planner: mockSheet('Planner', ['Token', 'Last Updated', 'Couple photo', 'Names', 'Venue'], [[
      COUPLE_TOKEN,
      '',
      '',
      'Ada & Ben',
      'The Barn',
    ]]),
    'Lead sources': mockSheet('Lead sources', ['Source'], [['Website']]),
    Data: mockSheet('Data', ['Stage', 'Stage date', 'Partner name', 'Email', 'Venue', 'Archive reason', 'Pipeline token'], [[
      'Follow up',
      '2026-12-20',
      '',
      '',
      '',
      '',
      COUPLE_TOKEN,
    ]]),
  }
}

function mockTrigger(handler, extra = {}) {
  return {
    getHandlerFunction: () => handler,
    getTriggerSourceId: () => extra.sourceId ?? '',
    ...extra,
  }
}

function loadCacheApi(options = {}) {
  const sheets = options.sheets ?? sampleSheets()
  const fetches = []
  const logs = []
  const props = { ...(options.props ?? { SYNC_WEBHOOK_SECRET: SECRET }) }
  const cacheStore = options.cacheStore ?? new Map()
  const triggers = options.triggers ?? []
  const createdTriggers = options.createdTriggers ?? []
  const triggerLookups = { count: 0 }
  const spreadsheet = {
    getSheetByName: (name) => sheets[name] ?? null,
    insertSheet: (name) => {
      sheets[name] = mockSheet(name, [], [])
      return sheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const context = {
    console,
    Logger: {
      log(message) {
        logs.push(String(message))
      },
    },
    SpreadsheetApp: {
      openById: () => spreadsheet,
      getActiveSpreadsheet: () => spreadsheet,
      flush() {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => props[key] ?? '',
        setProperty: (key, value) => {
          props[key] = value
        },
        deleteProperty: (key) => {
          delete props[key]
        },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (key) => cacheStore.get(key) ?? null,
        put: (key, value) => {
          cacheStore.set(key, value)
        },
        remove: (key) => {
          cacheStore.delete(key)
        },
      }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => options.lockAcquired !== false,
        waitLock() {},
        releaseLock() {},
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({
        text,
        setMimeType: () => ({
          getContent: () => text,
        }),
      }),
    },
    UrlFetchApp: {
      fetch: (url, fetchOptions) => {
        fetches.push({ url, options: fetchOptions })
        if (options.fetchThrows) throw new Error('network down')
        return {
          getResponseCode: () => options.status ?? 200,
          getContentText: () => JSON.stringify({ ok: true }),
        }
      },
    },
    Utilities: {
      formatDate: (value) => (value instanceof Date ? value.toISOString() : String(value ?? '')),
    },
    Session: {
      getScriptTimeZone: () => 'America/New_York',
    },
    DriveApp: {},
    ScriptApp: {
      getProjectTriggers: () => {
        triggerLookups.count += 1
        return triggers
      },
      deleteTrigger: (trigger) => {
        const index = triggers.indexOf(trigger)
        if (index >= 0) triggers.splice(index, 1)
      },
      newTrigger: (handler) => ({
        forSpreadsheet: (id) => ({
          onEdit: () => ({
            create: () => {
              const trigger = mockTrigger(handler, { sourceId: id })
              triggers.push(trigger)
              createdTriggers.push({ handler, id, kind: 'edit' })
            },
          }),
        }),
        timeBased: () => ({
          everyMinutes: (minutes) => ({
            create: () => {
              const trigger = mockTrigger(handler, { minutes })
              triggers.push(trigger)
              createdTriggers.push({ handler, minutes, kind: 'clock' })
            },
          }),
        }),
      }),
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return { api: context, fetches, logs, sheets, props, cacheStore, triggers, createdTriggers, triggerLookups }
}

function coupleFetches(fetches) {
  return fetches.filter((item) => String(item.url).includes('/api/sync/couple'))
}

function pullFetches(fetches) {
  return fetches.filter((item) => String(item.url).includes('/api/sync/pull'))
}

function payloadOf(fetch) {
  return JSON.parse(fetch.options.payload)
}

test('pushCoupleToCache_ no-ops cleanly when SYNC_WEBHOOK_SECRET is unset', () => {
  const { api, fetches } = loadCacheApi({ props: {} })
  api.pushCoupleToCache_(COUPLE_TOKEN)
  api.pushCoupleToCache_(COUPLE_TOKEN, { deleted: true })
  api.pushCouplesToCache_([COUPLE_TOKEN])
  api.triggerFullCachePull_()
  assert.deepEqual(fetches, [])
})

test('pushCoupleToCache_ sends Bearer secret and { token, couple, fields } on upsert', () => {
  const { api, fetches } = loadCacheApi()
  api.pushCoupleToCache_(COUPLE_TOKEN)
  const calls = coupleFetches(fetches)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://pipeline-cache.apps.grok.bot/api/sync/couple')
  assert.equal(calls[0].options.method, 'post')
  assert.equal(calls[0].options.muteHttpExceptions, true)
  assert.equal(calls[0].options.contentType, 'application/json')
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${SECRET}`)
  const body = payloadOf(calls[0])
  assert.equal(body.token, COUPLE_TOKEN)
  assert.equal(body.couple.token, COUPLE_TOKEN)
  assert.equal(body.couple.names, 'Ada & Ben')
  assert.equal(body.couple.bookingStatus, 'Follow up')
  assert.equal(body.couple.photo, '')
  assert.equal(typeof body.couple.fields, 'object')
  assert.equal(body.fields.Names, 'Ada & Ben')
  assert.equal(body.fields.Venue, 'The Barn')
  assert.equal(typeof body.payment, 'object')
  assert.equal(body.payment.retainerPaid, false)
  assert.equal(body.deleted, undefined)
})

test('pushCoupleToCache_ sends { token, deleted: true } on delete', () => {
  const { api, fetches } = loadCacheApi()
  api.pushCoupleToCache_(COUPLE_TOKEN, { deleted: true })
  const calls = coupleFetches(fetches)
  assert.equal(calls.length, 1)
  assert.deepEqual(payloadOf(calls[0]), { token: COUPLE_TOKEN, deleted: true })
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${SECRET}`)
})

test('pushCoupleToCache_ swallows HTTP 500 and network errors without throwing', () => {
  const http = loadCacheApi({ status: 500 })
  assert.doesNotThrow(() => http.api.pushCoupleToCache_(COUPLE_TOKEN))
  assert.equal(coupleFetches(http.fetches).length, 1)
  assert.equal(http.logs.some((line) => line.includes('HTTP 500')), true)

  const network = loadCacheApi({ fetchThrows: true })
  assert.doesNotThrow(() => network.api.pushCoupleToCache_(COUPLE_TOKEN))
  assert.equal(network.logs.some((line) => line.includes('failed')), true)
})

test('pushCouplesToCache_ deduplicates tokens', () => {
  const { api, fetches } = loadCacheApi()
  api.pushCouplesToCache_([COUPLE_TOKEN, COUPLE_TOKEN, 'TOK-CACHE', '', null])
  const calls = coupleFetches(fetches)
  assert.equal(calls.length, 1)
  assert.equal(payloadOf(calls[0]).token, COUPLE_TOKEN)
})

test('onSheetEditSyncCache routes Couples and Planner row edits to /api/sync/couple', () => {
  const sheets = sampleSheets()
  const { api, fetches } = loadCacheApi({ sheets })

  api.onSheetEditSyncCache({
    range: {
      getSheet: () => sheets.Couples,
      getRow: () => 2,
      getNumRows: () => 1,
    },
  })
  api.onSheetEditSyncCache({
    range: {
      getSheet: () => sheets.Planner,
      getRow: () => 2,
      getNumRows: () => 1,
    },
  })

  const calls = coupleFetches(fetches)
  assert.equal(calls.length, 2)
  assert.equal(payloadOf(calls[0]).token, COUPLE_TOKEN)
  assert.equal(payloadOf(calls[1]).token, COUPLE_TOKEN)
  assert.equal(pullFetches(fetches).length, 0)
})

test('onSheetEditSyncCache routes Lead sources edits to /api/sync/pull', () => {
  const sheets = sampleSheets()
  const { api, fetches } = loadCacheApi({ sheets })
  api.onSheetEditSyncCache({
    range: {
      getSheet: () => sheets['Lead sources'],
      getRow: () => 2,
      getNumRows: () => 1,
    },
  })
  const pulls = pullFetches(fetches)
  assert.equal(pulls.length, 1)
  assert.equal(pulls[0].url, 'https://pipeline-cache.apps.grok.bot/api/sync/pull')
  assert.equal(pulls[0].options.headers.Authorization, `Bearer ${SECRET}`)
  assert.deepEqual(payloadOf(pulls[0]), {})
  assert.equal(coupleFetches(fetches).length, 0)
})

test('syncCachePull posts a full pull and no-ops when SYNC_WEBHOOK_SECRET is unset', () => {
  const unset = loadCacheApi({ props: {} })
  assert.doesNotThrow(() => unset.api.syncCachePull())
  assert.deepEqual(unset.fetches, [])

  const ready = loadCacheApi()
  ready.api.syncCachePull()
  const pulls = pullFetches(ready.fetches)
  assert.equal(pulls.length, 1)
  assert.equal(pulls[0].url, 'https://pipeline-cache.apps.grok.bot/api/sync/pull')
  assert.equal(pulls[0].options.headers.Authorization, `Bearer ${SECRET}`)
  assert.deepEqual(payloadOf(pulls[0]), {})
})

test('syncCachePull skips the full pull while a card save is marked busy', () => {
  const cacheStore = new Map([['cardSaveBusy', '1']])
  const ready = loadCacheApi({ cacheStore })
  ready.api.syncCachePull()
  assert.equal(pullFetches(ready.fetches).length, 0)
})

test('syncCachePull swallows HTTP 500 and network errors without throwing', () => {
  const http = loadCacheApi({ status: 500 })
  assert.doesNotThrow(() => http.api.syncCachePull())
  assert.equal(pullFetches(http.fetches).length, 1)

  const network = loadCacheApi({ fetchThrows: true })
  assert.doesNotThrow(() => network.api.syncCachePull())
})

test('installCacheSyncTriggers installs one 5-minute syncCachePull trigger and stays idempotent', () => {
  const createdTriggers = []
  const { api, createdTriggers: created } = loadCacheApi({ createdTriggers })
  api.installCacheSyncTriggers()
  api.installCacheSyncTriggers()
  const clocks = created.filter((item) => item.kind === 'clock')
  assert.equal(clocks.length, 1)
  assert.equal(clocks[0].handler, 'syncCachePull')
  assert.equal(clocks[0].minutes, 5)
})

test('maybeEnsureCachePullTrigger_ creates the missing 5-minute trigger and then skips for an hour', () => {
  const loaded = loadCacheApi({ props: { SYNC_WEBHOOK_SECRET: SECRET } })
  loaded.api.maybeEnsureCachePullTrigger_()
  assert.equal(loaded.createdTriggers.filter((item) => item.kind === 'clock').length, 1)
  const lookupsAfterFirst = loaded.triggerLookups.count
  assert.equal(lookupsAfterFirst > 0, true)

  loaded.api.maybeEnsureCachePullTrigger_()
  loaded.api.doGet({ parameter: { action: 'unknown' } })
  loaded.api.doPost({ postData: { contents: '{"action":"unknown"}' } })
  assert.equal(loaded.triggerLookups.count, lookupsAfterFirst)
  assert.equal(loaded.createdTriggers.filter((item) => item.kind === 'clock').length, 1)
})

test('maybeEnsureCachePullTrigger_ does not create a duplicate when the trigger already exists', () => {
  const triggers = [mockTrigger('syncCachePull', { minutes: 5 })]
  const loaded = loadCacheApi({ triggers, props: { SYNC_WEBHOOK_SECRET: SECRET } })
  loaded.api.maybeEnsureCachePullTrigger_()
  assert.equal(loaded.createdTriggers.filter((item) => item.kind === 'clock').length, 0)
  assert.equal(loaded.triggers.filter((trigger) => trigger.getHandlerFunction() === 'syncCachePull').length, 1)
})

test('cacheCoupleRecord_ reads one planner row instead of the whole Planner sheet', () => {
  const sheets = sampleSheets()
  sheets.Planner.rows.push(['tok-other', '', '', 'Other Couple', 'Hall'])
  sheets.Planner.rows.push(['tok-third', '', '', 'Third Couple', 'Inn'])
  const { api } = loadCacheApi({ sheets })
  let widePlannerReads = 0
  const planner = sheets.Planner
  const original = planner.getRange
  planner.getRange = (row, column, numRows = 1, numColumns = 1) => {
    if (numRows > 1 && numColumns > 2) widePlannerReads += 1
    return original(row, column, numRows, numColumns)
  }
  const record = api.cacheCoupleRecord_(COUPLE_TOKEN)
  assert.equal(record.token, COUPLE_TOKEN)
  assert.equal(record.fields.Names, 'Ada & Ben')
  assert.equal(widePlannerReads, 0)
})

test('Pipeline card mutations leave cache refresh to the proxy instead of a blocking webhook', () => {
  assert.equal(source.includes('function adminSetStatus_'), true)
  const setStatus = source.slice(source.indexOf('function adminSetStatus_'), source.indexOf('function writeCoupleTeam_'))
  const deleted = source.slice(source.indexOf('function adminDeleteCouple_'), source.indexOf('function listThumb_'))
  assert.equal(setStatus.includes('pushCoupleToCache_'), false)
  assert.equal(deleted.includes('pushCoupleToCache_'), false)
  assert.equal(source.includes('function onSheetEditSyncCache'), true)
  assert.equal(source.includes('function syncCachePull'), true)
})

test('maybeEnsureCachePullTrigger_ never throws when trigger APIs fail', () => {
  const loaded = loadCacheApi()
  loaded.api.ScriptApp.getProjectTriggers = () => {
    throw new Error('triggers unavailable')
  }
  assert.doesNotThrow(() => loaded.api.maybeEnsureCachePullTrigger_())
  assert.doesNotThrow(() => loaded.api.doGet({ parameter: { action: 'unknown' } }))
})
