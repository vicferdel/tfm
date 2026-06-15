import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { Alert, Chip, Paper, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'

import { FiltersPanel } from '@/components/FiltersPanel'
import { PhotoGrid } from '@/components/PhotoGrid'
import { PhotoViewerModal } from '@/components/PhotoViewerModal'
import { SearchBar } from '@/components/SearchBar'
import { UploadPanel } from '@/components/UploadPanel'
import { useFilteredPhotos } from '@/hooks/useFilteredPhotos'
import { useInfinitePhotos } from '@/hooks/useInfinitePhotos'
import { fetchPhotos } from '@/services/api'
import { useAppStore } from '@/store/appStore'
import type { PhotoItem } from '@/types/photo'

export function PhotosPage() {
  const filters = useAppStore((state) => state.filters)
  const viewer = useAppStore((state) => state.viewer)
  const openViewer = useAppStore((state) => state.openViewer)
  const closeViewer = useAppStore((state) => state.closeViewer)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadPhotos = useCallback(async () => {
    try {
      setError(null)
      setPhotos(await fetchPhotos())
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar las fotos.')
    }
  }, [])

  useEffect(() => {
    void loadPhotos()
  }, [loadPhotos])

  const filteredPhotos = useFilteredPhotos(photos, filters)
  const { hasMore, sentinelRef, visibleItems } = useInfinitePhotos(filteredPhotos)

  return (
    <Stack spacing={3}>
      <UploadPanel onUploaded={loadPhotos} photosCount={photos.length} />

      {error ? <Alert severity="error">{error}</Alert> : null}

      <Paper
        variant="outlined"
        sx={{
          p: 2.5,
          borderRadius: 6,
        }}
      >
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            sx={{
              alignItems: {
                xs: 'flex-start',
                md: 'center',
              },
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Explora tu mosaico
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip color="primary" label={`${filteredPhotos.length} resultados`} />
              <Chip
                icon={<TuneRoundedIcon />}
                label="Análisis remoto + scroll infinito"
                variant="outlined"
              />
            </Stack>
          </Stack>

          <SearchBar />
          <FiltersPanel />
        </Stack>
      </Paper>

      <PhotoGrid
        hasMore={hasMore}
        onPhotoClick={openViewer}
        photos={visibleItems}
        sentinelRef={sentinelRef}
      />

      <PhotoViewerModal
        activePhotoId={viewer.activePhotoId}
        onClose={closeViewer}
        onSelectPhoto={openViewer}
        open={viewer.open}
        photos={filteredPhotos}
      />
    </Stack>
  )
}
