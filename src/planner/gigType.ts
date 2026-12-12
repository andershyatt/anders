export type GigType = 'Wedding' | 'Party' | 'Corporate'

export function gigTypeOf(value: string | undefined): GigType {
  const text = (value ?? '').trim().toLowerCase()
  if (text === 'party') return 'Party'
  if (text === 'corporate' || text === 'corporate event') return 'Corporate'
  return 'Wedding'
}

/** Card and form label. Corporate is stored as Corporate and shown as Corporate Event. */
export function gigTypeLabel(gig: GigType): string {
  if (gig === 'Corporate') return 'Corporate Event'
  return gig
}

export function isWeddingGig(gig: GigType): boolean {
  return gig === 'Wedding'
}

export function defaultLockDays(gig: GigType): number {
  return gig === 'Wedding' ? 7 : 3
}

/** Blank uses the gig default. A saved number is that gig's lock, capped at a year. */
export function resolvedLockDays(gig: GigType, raw: string | number | undefined): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.min(Math.floor(raw), 365)
  const text = String(raw ?? '').trim()
  if (!text) return defaultLockDays(gig)
  const parsed = Number.parseInt(text, 10)
  if (!Number.isFinite(parsed) || parsed < 0) return defaultLockDays(gig)
  return Math.min(parsed, 365)
}
