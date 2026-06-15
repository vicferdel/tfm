export type PhotoSource = 'local' | 'google' | 'dropbox' | 'onedrive' | 'icloud'

export type SortOrder = 'newest' | 'oldest'
export type ProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed'
export type SimilarityGroupType = 'duplicate' | 'similar' | 'related'
export type SuggestionStatus = 'pending' | 'kept' | 'ignored' | 'suggested_delete'
export type DecisionType = 'keep' | 'suggest_delete' | 'ignore'

export interface PhotoQualityMetrics {
  blurScore: number
  exposureScore: number
  resolutionScore: number
  brisqueScore?: number | null
  computedAt: string
}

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
  format?: string
  qualityScore?: number | null
  processingStatus?: ProcessingStatus
  analysisError?: string | null
  protectedFromDeletion?: boolean
  isFavorite?: boolean
  isEdited?: boolean
  qualityMetrics?: PhotoQualityMetrics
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

export interface SimilarityGroupItem {
  photo: PhotoItem
  similarityScore: number
  rankInGroup: number
  isRecommendedKeep: boolean
}

export interface SimilarityGroup {
  id: string
  groupType: SimilarityGroupType
  anchorPhotoId?: string | null
  recommendedKeepPhotoId?: string | null
  createdAt: string
  updatedAt: string
  items: SimilarityGroupItem[]
}

export interface SimilarPhotoMatch {
  photo: PhotoItem
  similarityScore: number
  groupType: SimilarityGroupType
}

export interface DeletionSuggestion {
  id: string
  photo: PhotoItem
  groupId?: string | null
  reasonCode: string
  reasonText: string
  confidence: number
  status: SuggestionStatus
  createdAt: string
  updatedAt: string
}
