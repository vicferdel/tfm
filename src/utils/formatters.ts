import type { PhotoSource } from '@/types/photo'

const sourceLabels: Record<PhotoSource, string> = {
  local: 'Dispositivo',
  google: 'Google Photos',
  dropbox: 'Dropbox',
  onedrive: 'OneDrive',
  icloud: 'iCloud',
}

export function formatPhotoDate(value: string) {
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
  }).format(new Date(value))
}

export function formatMonthYear(value: string) {
  return new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

export function getSourceLabel(source: PhotoSource) {
  return sourceLabels[source]
}
