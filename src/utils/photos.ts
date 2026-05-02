import type { AlbumSummary, PhotoItem, SortOrder } from '@/types/photo'
import { formatMonthYear } from '@/utils/formatters'
import { getSourceLabel } from '@/utils/formatters'

export function createPhotoId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

export function sortPhotos(photos: PhotoItem[], sortOrder: SortOrder) {
  return [...photos].sort((left, right) => {
    const leftTime = new Date(left.createdAt).getTime()
    const rightTime = new Date(right.createdAt).getTime()

    return sortOrder === 'newest' ? rightTime - leftTime : leftTime - rightTime
  })
}

export function buildAlbumSummaries(photos: PhotoItem[]) {
  const groups = new Map<string, AlbumSummary>()

  for (const photo of photos) {
    const monthLabel = formatMonthYear(photo.createdAt)
    const key = `${photo.source}-${monthLabel}`
    const current = groups.get(key)

    if (current) {
      current.count += 1
      if (new Date(photo.createdAt) > new Date(current.createdAt)) {
        current.createdAt = photo.createdAt
        current.cover = photo.thumbnail
      }
      continue
    }

    groups.set(key, {
      id: key,
      title: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
      subtitle: getSourceLabel(photo.source),
      cover: photo.thumbnail,
      count: 1,
      source: photo.source,
      createdAt: photo.createdAt,
    })
  }

  return [...groups.values()].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  )
}
