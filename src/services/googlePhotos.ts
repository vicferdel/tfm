import type { PhotoItem } from '@/types/photo'
import { createPhotoId } from '@/utils/photos'

interface GooglePhotosApiResponse {
  mediaItems?: GoogleMediaItem[]
}

interface GoogleMediaItem {
  baseUrl: string
  filename: string
  id: string
  mediaMetadata?: {
    creationTime?: string
    width?: string
    height?: string
  }
  mimeType?: string
}

export const GOOGLE_PHOTOS_SCOPE =
  'https://www.googleapis.com/auth/photoslibrary.readonly'

export async function importGooglePhotos(accessToken: string, pageSize = 60) {
  const response = await fetch(
    `https://photoslibrary.googleapis.com/v1/mediaItems?pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  )

  if (!response.ok) {
    throw new Error('No se pudieron importar fotos desde Google Photos.')
  }

  const payload = (await response.json()) as GooglePhotosApiResponse

  return (payload.mediaItems ?? [])
    .filter((item) => item.mimeType?.startsWith('image/'))
    .map<PhotoItem>((item) => ({
      id: createPhotoId(`google-${item.id}`),
      name: item.filename,
      src: `${item.baseUrl}=w2400-h1600`,
      thumbnail: `${item.baseUrl}=w900-h900-c`,
      source: 'google',
      createdAt: item.mediaMetadata?.creationTime ?? new Date().toISOString(),
      mimeType: item.mimeType,
      width: item.mediaMetadata?.width ? Number(item.mediaMetadata.width) : undefined,
      height: item.mediaMetadata?.height
        ? Number(item.mediaMetadata.height)
        : undefined,
    }))
}
