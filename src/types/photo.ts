export type PhotoSource = 'local' | 'google' | 'dropbox' | 'onedrive' | 'icloud'

export type SortOrder = 'newest' | 'oldest'

export interface PhotoItem {
  id: string
  name: string
  src: string
  thumbnail: string
  source: PhotoSource
  createdAt: string
  mimeType?: string
  size?: number
  width?: number
  height?: number
  album?: string
  relativePath?: string
}

export interface PhotoFilters {
  query: string
  source: 'all' | PhotoSource
  dateFrom: string
  dateTo: string
  sortOrder: SortOrder
}

export interface AlbumSummary {
  id: string
  title: string
  subtitle: string
  cover: string
  count: number
  source: PhotoSource
  createdAt: string
}
