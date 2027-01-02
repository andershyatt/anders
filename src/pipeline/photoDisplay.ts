import { inlinePhotoLongEdge, photoSizeFromDataUrl, TINY_DRIVE_FALLBACK_EDGE } from '../photoCache'

/** Collapsed Pipeline list photos render at 72 CSS px. */
export const LIST_PHOTO_CSS_PX = 72
/** List images must be at least 2x the 72px slot. */
export const LIST_PHOTO_MIN_EDGE = LIST_PHOTO_CSS_PX * 2
/** Pipeline cards max out at 980 CSS px. */
export const CARD_HERO_MAX_CSS_PX = 980

function isInlineOrEmpty(photo: string | undefined): boolean {
  return !photo || photo.startsWith('data:image')
}

/** Fixture and remote URLs have no inline pixels; treat them as already sized for display. */
function inlineEdgeOrUnknown(photo: string | undefined): number | null {
  if (!photo) return 0
  if (!photo.startsWith('data:image')) return null
  return inlinePhotoLongEdge(photo)
}

/** True when a list thumbnail has at least 2x the pixels of its 72px slot. */
export function photoFitsList(photo: string | undefined): boolean {
  const edge = inlineEdgeOrUnknown(photo)
  if (edge == null) return Boolean(photo)
  return edge >= LIST_PHOTO_MIN_EDGE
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

export function listPhotoForDisplay(photo: string | undefined): string {
  return photoFitsList(photo) ? (photo ?? '') : ''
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

export function listPhotoSrcSet(photo: string): { srcSet?: string; sizes: string } {
  const size = photo.startsWith('data:image') ? photoSizeFromDataUrl(photo) : null
  return {
    srcSet: size ? `${photo} ${size.width}w` : undefined,
    sizes: `${LIST_PHOTO_CSS_PX}px`,
  }
}

export function isInlinePhotoUrl(photo: string | undefined): boolean {
  return isInlineOrEmpty(photo) && Boolean(photo)
}
