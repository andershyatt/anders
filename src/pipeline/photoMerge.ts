import type { PipelineCouple } from './types'

export function isInlinePhoto(photo: string | undefined): boolean {
  return Boolean(photo && photo.startsWith('data:image'))
}

/** Keep a cached thumbnail when the list payload left photos out. */
export function keepCachedPhoto(fresh: string | undefined, cached: string | undefined): string {
  if (isInlinePhoto(fresh)) return fresh ?? ''
  if (isInlinePhoto(cached)) return cached ?? ''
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
