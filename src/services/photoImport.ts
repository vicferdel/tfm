import type { PhotoItem } from '@/types/photo'
import { createPhotoId } from '@/utils/photos'

export function importLocalFiles(files: File[]) {
  const imageFiles = files.filter((file) => file.type.startsWith('image/'))

  return imageFiles.map<PhotoItem>((file) => {
    const objectUrl = URL.createObjectURL(file)

    return {
      id: createPhotoId('local'),
      name: file.name,
      src: objectUrl,
      thumbnail: objectUrl,
      source: 'local',
      createdAt: new Date(file.lastModified || Date.now()).toISOString(),
      mimeType: file.type,
      size: file.size,
    }
  })
}
