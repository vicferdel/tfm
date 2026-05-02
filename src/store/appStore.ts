import type { PaletteMode } from '@mui/material'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { PhotoFilters, PhotoItem } from '@/types/photo'
import { sortPhotos } from '@/utils/photos'

const initialFilters: PhotoFilters = {
  query: '',
  source: 'all',
  dateFrom: '',
  dateTo: '',
  sortOrder: 'newest',
}

interface ViewerState {
  open: boolean
  activePhotoId?: string
}

interface AppState {
  colorMode: PaletteMode
  menuOpen: boolean
  photos: PhotoItem[]
  filters: PhotoFilters
  viewer: ViewerState
  toggleColorMode: () => void
  setMenuOpen: (open: boolean) => void
  addPhotos: (photos: PhotoItem[]) => void
  setQuery: (query: string) => void
  setFilter: <Key extends keyof PhotoFilters>(
    key: Key,
    value: PhotoFilters[Key],
  ) => void
  resetFilters: () => void
  openViewer: (photoId: string) => void
  closeViewer: () => void
}

function mergePhotos(current: PhotoItem[], incoming: PhotoItem[]) {
  const photoMap = new Map<string, PhotoItem>()

  for (const photo of [...incoming, ...current]) {
    photoMap.set(photo.id, photo)
  }

  return sortPhotos([...photoMap.values()], 'newest')
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      colorMode: 'light',
      menuOpen: false,
      photos: [],
      filters: initialFilters,
      viewer: {
        open: false,
      },
      toggleColorMode: () =>
        set((state) => ({
          colorMode: state.colorMode === 'light' ? 'dark' : 'light',
        })),
      setMenuOpen: (open) => set({ menuOpen: open }),
      addPhotos: (photos) =>
        set((state) => ({
          photos: mergePhotos(state.photos, photos),
        })),
      setQuery: (query) =>
        set((state) => ({
          filters: {
            ...state.filters,
            query,
          },
        })),
      setFilter: (key, value) =>
        set((state) => ({
          filters: {
            ...state.filters,
            [key]: value,
          },
        })),
      resetFilters: () =>
        set({
          filters: initialFilters,
        }),
      openViewer: (photoId) =>
        set({
          viewer: {
            open: true,
            activePhotoId: photoId,
          },
        }),
      closeViewer: () =>
        set({
          viewer: {
            open: false,
          },
        }),
    }),
    {
      name: 'mosaic-gallery-ui',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        colorMode: state.colorMode,
      }),
    },
  ),
)
