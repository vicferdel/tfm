import { useMemo } from 'react'

import type { PhotoFilters, PhotoItem } from '@/types/photo'
import { sortPhotos } from '@/utils/photos'

export function useFilteredPhotos(photos: PhotoItem[], filters: PhotoFilters) {
  return useMemo(() => {
    const normalizedQuery = filters.query.trim().toLowerCase()
    const dateFrom = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`) : null
    const dateTo = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59`) : null

    const filtered = photos.filter((photo) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        photo.name.toLowerCase().includes(normalizedQuery)
      const matchesSource =
        filters.source === 'all' || photo.source === filters.source
      const createdAt = new Date(photo.createdAt)
      const matchesDateFrom = !dateFrom || createdAt >= dateFrom
      const matchesDateTo = !dateTo || createdAt <= dateTo

      return matchesQuery && matchesSource && matchesDateFrom && matchesDateTo
    })

    return sortPhotos(filtered, filters.sortOrder)
  }, [filters, photos])
}
