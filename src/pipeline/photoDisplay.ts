import { inlinePhotoLongEdge, photoSizeFromDataUrl, TINY_DRIVE_FALLBACK_EDGE } from '../photoCache'

/** Pipeline cards max out at 980 CSS px. */
export const CARD_HERO_MAX_CSS_PX = 980

/** Fixture and remote URLs have no inline pixels; treat them as already sized for display. */
function inlineEdgeOrUnknown(photo: string | undefined): number | null {
  if (!photo) return 0
  if (!photo.startsWith('data:image')) return null
  return inlinePhotoLongEdge(photo)
}

/**
 * Card pages show the full-resolution couple photo.
 * Drive's ~160px fallback is never stretched across the hero. A 501px original is kept.
 */
export function photoFitsCard(photo: string | undefined): boolean {
  if (!photo) return false
  const edge = inlineEdgeOrUnknown(photo)
  if (edge == null) return true
  return edge >= TINY_DRIVE_FALLBACK_EDGE
}

export function cardPhotoForDisplay(photo: string | undefined): string {
  return photoFitsCard(photo) ? (photo ?? '') : ''
}

export function cardPhotoSrcSet(photo: string): { srcSet?: string; sizes: string; width?: number; height?: number } {
  const size = photo.startsWith('data:image') ? photoSizeFromDataUrl(photo) : null
  return {
    srcSet: size ? `${photo} ${size.width}w` : undefined,
    sizes: `(max-width: ${CARD_HERO_MAX_CSS_PX}px) 100vw, ${CARD_HERO_MAX_CSS_PX}px`,
    width: size?.width,
    height: size?.height,
  }
}
