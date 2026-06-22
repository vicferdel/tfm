import type {
  DecisionType,
  DeletionSuggestion,
  PhotoItem,
  PhotoQualityMetrics,
  SimilarPhotoMatch,
  SimilarityGroup,
} from '@/types/photo'

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined
const API_BASE_URL = (configuredApiBaseUrl || 'http://localhost:8000/api').replace(/\/$/, '')
const MEDIA_BASE_URL = API_BASE_URL.replace(/\/api$/, '')

interface ApiPhoto {
  id: string
  original_filename: string
  image_url: string
  thumbnail_url?: string | null
  mime_type?: string | null
  file_size_bytes?: number | null
  width?: number | null
  height?: number | null
  format?: string | null
  captured_at?: string | null
  uploaded_at: string
  is_favorite: boolean
  is_edited: boolean
  processing_status: PhotoItem['processingStatus']
  quality_score?: number | null
  analysis_error?: string | null
  protected_from_deletion: boolean
  quality_metrics?: {
    blur_score: number
    exposure_score: number
    resolution_score: number
    brisque_score?: number | null
    computed_at: string
  } | null
}

interface ApiSimilarityGroup {
  id: string
  group_type: SimilarityGroup['groupType']
  anchor_photo_id?: string | null
  recommended_keep_photo_id?: string | null
  created_at: string
  updated_at: string
  items: Array<{
    photo: ApiPhoto
    similarity_score: number
    rank_in_group: number
    is_recommended_keep: boolean
  }>
}

interface ApiSimilarPhoto {
  photo: ApiPhoto
  similarity_score: number
  group_type: SimilarPhotoMatch['groupType']
}

interface ApiDeletionSuggestion {
  id: string
  photo: ApiPhoto
  group_id?: string | null
  reason_code: string
  reason_text: string
  confidence: number
  status: DeletionSuggestion['status']
  created_at: string
  updated_at: string
}

function buildMediaUrl(path: string | undefined | null) {
  if (!path) {
    return ''
  }
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path
  }
  return `${MEDIA_BASE_URL}${path}`
}

function mapQualityMetrics(metrics: ApiPhoto['quality_metrics']): PhotoQualityMetrics | undefined {
  if (!metrics) {
    return undefined
  }
  return {
    blurScore: metrics.blur_score,
    exposureScore: metrics.exposure_score,
    resolutionScore: metrics.resolution_score,
    brisqueScore: metrics.brisque_score,
    computedAt: metrics.computed_at,
  }
}

function mapPhoto(photo: ApiPhoto): PhotoItem {
  return {
    id: photo.id,
    name: photo.original_filename,
    src: buildMediaUrl(photo.image_url),
    thumbnail: buildMediaUrl(photo.thumbnail_url) || buildMediaUrl(photo.image_url),
    source: 'local',
    createdAt: photo.captured_at || photo.uploaded_at,
    mimeType: photo.mime_type || undefined,
    size: photo.file_size_bytes || undefined,
    width: photo.width || undefined,
    height: photo.height || undefined,
    format: photo.format || undefined,
    qualityScore: photo.quality_score,
    processingStatus: photo.processing_status,
    analysisError: photo.analysis_error,
    protectedFromDeletion: photo.protected_from_deletion,
    isFavorite: photo.is_favorite,
    isEdited: photo.is_edited,
    qualityMetrics: mapQualityMetrics(photo.quality_metrics),
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init)
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || `Error ${response.status}`)
  }
  return response.json() as Promise<T>
}

export async function fetchPhotos() {
  const response = await request<{ items: ApiPhoto[] }>('/photos')
  return response.items.map(mapPhoto)
}

export async function uploadPhotos(files: File[]) {
  return Promise.all(
    files.map(async (file) => {
      const formData = new FormData()
      formData.append('file', file)
      return request<{ photo_id: string; message: string }>('/photos/upload', {
        method: 'POST',
        body: formData,
      })
    }),
  )
}

export async function fetchSimilarityGroups() {
  const response = await request<{ items: ApiSimilarityGroup[] }>('/similarity-groups')
  return response.items.map<SimilarityGroup>((group) => ({
    id: group.id,
    groupType: group.group_type,
    anchorPhotoId: group.anchor_photo_id,
    recommendedKeepPhotoId: group.recommended_keep_photo_id,
    createdAt: group.created_at,
    updatedAt: group.updated_at,
    items: group.items.map((item) => ({
      photo: mapPhoto(item.photo),
      similarityScore: item.similarity_score,
      rankInGroup: item.rank_in_group,
      isRecommendedKeep: item.is_recommended_keep,
    })),
  }))
}

export async function fetchDeletionSuggestions() {
  const response = await request<{ items: ApiDeletionSuggestion[] }>('/deletion-suggestions')
  return response.items.map<DeletionSuggestion>((suggestion) => ({
    id: suggestion.id,
    photo: mapPhoto(suggestion.photo),
    groupId: suggestion.group_id,
    reasonCode: suggestion.reason_code,
    reasonText: suggestion.reason_text,
    confidence: suggestion.confidence,
    status: suggestion.status,
    createdAt: suggestion.created_at,
    updatedAt: suggestion.updated_at,
  }))
}

export async function submitPhotoDecision(photoId: string, decisionType: DecisionType) {
  return request(`/photos/${photoId}/decision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ decision_type: decisionType }),
  })
}

export async function reanalyzePhoto(photoId: string) {
  return request(`/photos/${photoId}/reanalyze`, {
    method: 'POST',
  })
}

export async function deletePhoto(photoId: string) {
  const response = await fetch(`${API_BASE_URL}/photos/${photoId}`, {
    method: 'DELETE',
  })
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || `Error ${response.status}`)
  }
}

export async function deletePhotos(photoIds: string[]) {
  return request<{ deleted_count: number; message: string }>('/photos/bulk-delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ photo_ids: photoIds }),
  })
}

export async function fetchSimilarPhotos(photoId: string) {
  const response = await request<{ items: ApiSimilarPhoto[] }>(`/photos/${photoId}/similar`)
  return response.items.map<SimilarPhotoMatch>((item) => ({
    photo: mapPhoto(item.photo),
    similarityScore: item.similarity_score,
    groupType: item.group_type,
  }))
}

export async function rebuildSimilarityGroups() {
  return request<{ message: string }>('/similarity-groups/rebuild', {
    method: 'POST',
  })
}
