import { inlinePhotoLongEdge } from '../photoCache'
import type { PipelineCouple } from './types'

export function isInlinePhoto(photo: string | undefined): boolean {
  return Boolean(photo && photo.startsWith('data:image'))
}

/** Keep a cached thumbnail when the list payload left photos out. Prefer the sharper inline copy. */
export function keepCachedPhoto(fresh: string | undefined, cached: string | undefined): string {
  const freshInline = isInlinePhoto(fresh)
  const cachedInline = isInlinePhoto(cached)
  if (freshInline && cachedInline) {
    return inlinePhotoLongEdge(fresh) >= inlinePhotoLongEdge(cached) ? (fresh ?? '') : (cached ?? '')
  }
  if (freshInline) return fresh ?? ''
  if (cachedInline) return cached ?? ''
  return fresh || cached || ''
}

export function mergeCouplePhotos(list: PipelineCouple[], previous: PipelineCouple[]): PipelineCouple[] {
  return list.map((item) => {
    const local = previous.find((couple) => couple.token === item.token)
    if (item.photoKey && local?.photoKey && item.photoKey !== local.photoKey) {
      return { ...item, photo: item.photo.startsWith('data:image') ? item.photo : '' }
    }
    return { ...item, photo: keepCachedPhoto(item.photo, local?.photo) }
  })
}

/** Copy photo fields onto the cards already on screen. Never replace typed or checked card values. */
export function applyHydratedPhotos(current: PipelineCouple[], hydrated: PipelineCouple[]): PipelineCouple[] {
  const byToken = new Map(hydrated.map((couple) => [couple.token, couple]))
  return current.map((couple) => {
    const next = byToken.get(couple.token)
    if (!next) return couple
    const photoKey = next.photoKey || couple.photoKey
    const photo = keepCachedPhoto(next.photo, couple.photo)
    if (photo === couple.photo && photoKey === couple.photoKey) return couple
    return { ...couple, photo, photoKey }
  })
}
