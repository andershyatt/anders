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

/** Blank means the card has never set a lock, so the gig default applies. 0 means deliberately unlocked. */
export function resolvedLockDays(gig: GigType, raw: string | number | undefined): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    if (raw <= 0) return 0
    return Math.min(Math.floor(raw), 365)
  }
  const text = String(raw ?? '').trim()
  if (!text) return defaultLockDays(gig)
  const parsed = Number.parseInt(text, 10)
  if (!Number.isFinite(parsed) || parsed < 0) return defaultLockDays(gig)
  if (parsed === 0) return 0
  return Math.min(parsed, 365)
}
