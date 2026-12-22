import type { VenueMatch } from './venueSearch'

export const PRIVATE_RESIDENCE_NAME = 'Private residence'
export const PRIVATE_RESIDENCE_ID = 'private-residence'

/** True when the typed venue is “Private residence” or a prefix of it, such as “priv”. */
export function isPrivateResidenceQuery(query: string): boolean {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ')
  if (normalized.length < 3) return false
  const target = PRIVATE_RESIDENCE_NAME.toLowerCase()
  return target.startsWith(normalized) || normalized.startsWith(target)
}

export function isPrivateResidenceMatch(place: Pick<VenueMatch, 'id' | 'name'>): boolean {
  return place.id === PRIVATE_RESIDENCE_ID || place.name.trim().toLowerCase() === PRIVATE_RESIDENCE_NAME.toLowerCase()
}

export function privateResidenceMatch(): VenueMatch {
  return {
    id: PRIVATE_RESIDENCE_ID,
    name: PRIVATE_RESIDENCE_NAME,
    address: '',
    source: 'photon',
  }
}

/** Puts the Private residence choice first when the query matches, without dropping Places results. */
export function withPrivateResidenceOption(query: string, matches: VenueMatch[]): VenueMatch[] {
  if (!isPrivateResidenceQuery(query)) return matches
  const rest = matches.filter((match) => !isPrivateResidenceMatch(match))
  return [privateResidenceMatch(), ...rest]
}
