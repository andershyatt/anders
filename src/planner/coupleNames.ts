/** First word of a stored name. Couples see first names only under Basics. */
export function firstNameOf(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.split(/\s+/)[0] ?? ''
}

/**
 * Planner Basics names stay first names, in the existing "Sara & Neal" style.
 * Full-name fields are never shown to couples.
 */
export function coupleFirstNames(names: string): string {
  const text = names.trim()
  if (!text) return ''
  const parts = text
    .split(/\s*(?:&|\band\b|\+)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length <= 1) return firstNameOf(text)
  return parts.map(firstNameOf).filter(Boolean).join(' & ')
}

export function plannerDisplayNames(gigType: string | undefined, names: string): string {
  if (gigType === 'Party' || gigType === 'Corporate') return names.trim()
  return coupleFirstNames(names) || names.trim()
}
