/** First word of a stored name, used for couple-facing and Pipeline display. */
export function firstNameOf(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.split(/\s+/)[0] ?? ''
}

/**
 * Couple Names shown as first names, keeping the existing "Sara & Neal" style.
 * "Avery Collins & Jordan Hale" becomes "Avery & Jordan".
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

/** Wedding cards show first names. Party and corporate keep the stored client name. */
export function pipelineDisplayNames(gigType: string, names: string): string {
  return gigType === 'Wedding' ? coupleFirstNames(names) || names.trim() : names.trim()
}

/** Partner 2 full name, falling back to the older Partner name column. */
export function partnerFullNameOf(couple: { partnerFullName?: string; partnerName?: string }): string {
  return (couple.partnerFullName ?? '').trim() || (couple.partnerName ?? '').trim()
}
