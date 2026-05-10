import type { PhotoItem } from '@/types/photo'
import { createPhotoId } from '@/utils/photos'

function getRelativeDirectory(relativePath: string) {
  const segments = relativePath.split('/').filter(Boolean)

  return segments.slice(0, -1).join(' / ')
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }

      reject(new Error(`No se pudo leer ${file.name}.`))
    }

    reader.onerror = () => {
      reject(new Error(`No se pudo leer ${file.name}.`))
    }

    reader.readAsDataURL(file)
  })
}

export async function importLocalFiles(files: File[]) {
  const imageFiles = files.filter((file) => file.type.startsWith('image/'))

  return Promise.all(
    imageFiles.map<Promise<PhotoItem>>(async (file) => {
      const dataUrl = await readFileAsDataUrl(file)
      const relativePath = file.webkitRelativePath || undefined

      return {
        id: createPhotoId('local'),
        name: file.name,
        src: dataUrl,
        thumbnail: dataUrl,
        source: 'local',
        createdAt: new Date(file.lastModified || Date.now()).toISOString(),
        mimeType: file.type,
        size: file.size,
        album: relativePath ? getRelativeDirectory(relativePath) : undefined,
        relativePath,
      }
    }),
  )
}
