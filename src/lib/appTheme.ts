export const THEME_STORAGE_KEY = 'anders-apps-theme'

export type AppTheme = 'light' | 'dark'

export type ThemeStorage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type ThemeRoot = {
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
  style: { colorScheme: string }
}

const THEME_COLOR: Record<AppTheme, string> = {
  light: '#292929',
  dark: '#161412',
}

function defaultStorage(): ThemeStorage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function defaultRoot(): ThemeRoot | null {
  if (typeof document === 'undefined') return null
  return document.documentElement
}

export function normalizeTheme(value: string | null | undefined): AppTheme {
  return value === 'dark' ? 'dark' : 'light'
}

export function readStoredTheme(storage: ThemeStorage | null = defaultStorage()): AppTheme {
  if (!storage) return 'light'
  try {
    return normalizeTheme(storage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'light'
  }
}

export function writeStoredTheme(theme: AppTheme, storage: ThemeStorage | null = defaultStorage()): void {
  if (!storage) return
  try {
    storage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    /* Private mode and full storage should not block the toggle. */
  }
}

function syncThemeColor(theme: AppTheme): void {
  if (typeof document === 'undefined') return
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[theme])
}

export function applyTheme(theme: AppTheme, root: ThemeRoot | null = defaultRoot()): void {
  if (!root) return
  if (theme === 'dark') root.setAttribute('data-theme', 'dark')
  else root.removeAttribute('data-theme')
  root.style.colorScheme = theme
  if (root === defaultRoot()) syncThemeColor(theme)
}

export function applySavedTheme(
  storage: ThemeStorage | null = defaultStorage(),
  root: ThemeRoot | null = defaultRoot(),
): AppTheme {
  const theme = readStoredTheme(storage)
  applyTheme(theme, root)
  return theme
}

export function setTheme(
  theme: AppTheme,
  storage: ThemeStorage | null = defaultStorage(),
  root: ThemeRoot | null = defaultRoot(),
): AppTheme {
  const next = normalizeTheme(theme)
  writeStoredTheme(next, storage)
  applyTheme(next, root)
  return next
}

export function toggleTheme(
  storage: ThemeStorage | null = defaultStorage(),
  root: ThemeRoot | null = defaultRoot(),
): AppTheme {
  const next = readStoredTheme(storage) === 'dark' ? 'light' : 'dark'
  return setTheme(next, storage, root)
}
