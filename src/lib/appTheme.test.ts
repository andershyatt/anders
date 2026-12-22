import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  THEME_STORAGE_KEY,
  applySavedTheme,
  applyTheme,
  normalizeTheme,
  readStoredTheme,
  setTheme,
  toggleTheme,
  writeStoredTheme,
  type ThemeRoot,
  type ThemeStorage,
} from './appTheme.ts'

function memoryStorage(initial: Record<string, string> = {}): ThemeStorage & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
    },
    setItem(key, value) {
      data[key] = value
    },
  }
}

function memoryRoot(): ThemeRoot & { attrs: Record<string, string> } {
  const attrs: Record<string, string> = {}
  return {
    attrs,
    style: { colorScheme: '' },
    setAttribute(name, value) {
      attrs[name] = value
    },
    removeAttribute(name) {
      delete attrs[name]
    },
  }
}

test('theme defaults to light when nothing is stored', () => {
  assert.equal(readStoredTheme(memoryStorage()), 'light')
  assert.equal(normalizeTheme(null), 'light')
  assert.equal(normalizeTheme('sepia'), 'light')
})

test('stored dark theme is restored and shared under one key', () => {
  const storage = memoryStorage({ [THEME_STORAGE_KEY]: 'dark' })
  assert.equal(THEME_STORAGE_KEY, 'anders-apps-theme')
  assert.equal(readStoredTheme(storage), 'dark')
})

test('writing a theme persists light or dark', () => {
  const storage = memoryStorage()
  writeStoredTheme('dark', storage)
  assert.equal(storage.data[THEME_STORAGE_KEY], 'dark')
  writeStoredTheme('light', storage)
  assert.equal(storage.data[THEME_STORAGE_KEY], 'light')
})

test('applyTheme sets data-theme and color-scheme for dark, and clears them for light', () => {
  const root = memoryRoot()
  applyTheme('dark', root)
  assert.equal(root.attrs['data-theme'], 'dark')
  assert.equal(root.style.colorScheme, 'dark')
  applyTheme('light', root)
  assert.equal(root.attrs['data-theme'], undefined)
  assert.equal(root.style.colorScheme, 'light')
})

test('applySavedTheme paints the stored choice before the apps render', () => {
  const storage = memoryStorage({ [THEME_STORAGE_KEY]: 'dark' })
  const root = memoryRoot()
  assert.equal(applySavedTheme(storage, root), 'dark')
  assert.equal(root.attrs['data-theme'], 'dark')
  assert.equal(root.style.colorScheme, 'dark')
})

test('toggleTheme flips the stored choice and the document theme', () => {
  const storage = memoryStorage()
  const root = memoryRoot()
  assert.equal(toggleTheme(storage, root), 'dark')
  assert.equal(storage.data[THEME_STORAGE_KEY], 'dark')
  assert.equal(root.attrs['data-theme'], 'dark')
  assert.equal(toggleTheme(storage, root), 'light')
  assert.equal(storage.data[THEME_STORAGE_KEY], 'light')
  assert.equal(root.attrs['data-theme'], undefined)
})

test('setTheme writes the shared key used by Planner and Pipeline', () => {
  const storage = memoryStorage()
  const root = memoryRoot()
  assert.equal(setTheme('dark', storage, root), 'dark')
  assert.equal(readStoredTheme(storage), 'dark')
})

test('storage failures fall back to light and do not throw', () => {
  const broken: ThemeStorage = {
    getItem() {
      throw new Error('blocked')
    },
    setItem() {
      throw new Error('blocked')
    },
  }
  assert.equal(readStoredTheme(broken), 'light')
  writeStoredTheme('dark', broken)
  assert.equal(toggleTheme(broken, memoryRoot()), 'dark')
})
