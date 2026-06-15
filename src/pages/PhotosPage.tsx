import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import TravelExploreRoundedIcon from '@mui/icons-material/TravelExploreRounded'
import { Alert, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'

import { FiltersPanel } from '@/components/FiltersPanel'
import { PhotoGrid } from '@/components/PhotoGrid'
import { PhotoViewerModal } from '@/components/PhotoViewerModal'
import { SearchBar } from '@/components/SearchBar'
import { UploadPanel } from '@/components/UploadPanel'
import { useFilteredPhotos } from '@/hooks/useFilteredPhotos'
import { useInfinitePhotos } from '@/hooks/useInfinitePhotos'
import {
  deletePhoto,
  fetchPhotos,
  fetchSimilarPhotos,
  rebuildSimilarityGroups,
} from '@/services/api'
import { useAppStore } from '@/store/appStore'
import type { PhotoItem, SimilarPhotoMatch } from '@/types/photo'

const similarGroupLabels = {
  duplicate: 'Duplicada',
  similar: 'Muy similar',
  related: 'Relacionada',
} as const

export function PhotosPage() {
  const filters = useAppStore((state) => state.filters)
  const viewer = useAppStore((state) => state.viewer)
  const openViewer = useAppStore((state) => state.openViewer)
  const closeViewer = useAppStore((state) => state.closeViewer)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [similarSourceId, setSimilarSourceId] = useState<string | null>(null)
  const [similarMatches, setSimilarMatches] = useState<SimilarPhotoMatch[]>([])
  const [similarLoading, setSimilarLoading] = useState(false)
  const [rebuildingSimilarity, setRebuildingSimilarity] = useState(false)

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
  const selectedSimilarityPhoto = photos.find((photo) => photo.id === similarSourceId)

  const handleDeletePhoto = useCallback(
    async (photoId: string) => {
      const photo = photos.find((item) => item.id === photoId)
      if (!photo) {
        return
      }
      

      try {
        setActionMessage(null)
        await deletePhoto(photoId)
        if (similarSourceId === photoId) {
          setSimilarSourceId(null)
          setSimilarMatches([])
        } else {
          setSimilarMatches((current) => current.filter((item) => item.photo.id !== photoId))
        }
        await loadPhotos()
        setActionMessage(`Foto borrada: ${photo.name}`)
      } catch (deleteError) {
        setError(deleteError instanceof Error ? deleteError.message : 'No se pudo borrar la foto.')
      }
    },
    [loadPhotos, photos, similarSourceId],
  )

  const handleFindSimilar = useCallback(async (photoId: string) => {
    try {
      setActionMessage(null)
      setSimilarSourceId(photoId)
      setSimilarLoading(true)
      setSimilarMatches(await fetchSimilarPhotos(photoId))
    } catch (similarError) {
      setError(
        similarError instanceof Error
          ? similarError.message
          : 'No se pudieron calcular las fotos parecidas.',
      )
    } finally {
      setSimilarLoading(false)
    }
  }, [])

  const handleRebuildSimilarity = useCallback(async () => {
    try {
      setActionMessage(null)
      setRebuildingSimilarity(true)
      const response = await rebuildSimilarityGroups()
      await loadPhotos()
      if (similarSourceId) {
        setSimilarMatches(await fetchSimilarPhotos(similarSourceId))
      }
      setActionMessage(response.message)
    } catch (rebuildError) {
      setError(
        rebuildError instanceof Error
          ? rebuildError.message
          : 'No se pudo recalcular la similitud.',
      )
    } finally {
      setRebuildingSimilarity(false)
    }
  }, [loadPhotos, similarSourceId])

  return (
    <Stack spacing={3}>
      <UploadPanel onUploaded={loadPhotos} photosCount={photos.length} />

      {error ? <Alert severity="error">{error}</Alert> : null}
      {actionMessage ? <Alert severity="success">{actionMessage}</Alert> : null}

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
              <Button
                size="small"
                startIcon={
                  rebuildingSimilarity ? <CircularProgress color="inherit" size={16} /> : <AutorenewRoundedIcon />
                }
                variant="outlined"
                onClick={() => {
                  void handleRebuildSimilarity()
                }}
              >
                Recalcular similitud
              </Button>
            </Stack>
          </Stack>

          <SearchBar />
          <FiltersPanel />
        </Stack>
      </Paper>

      {selectedSimilarityPhoto ? (
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 6 }}>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}
            >
              <Stack spacing={0.5}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Fotos parecidas a {selectedSimilarityPhoto.name}
                </Typography>
                <Typography color="text.secondary">
                  Selecciona cualquier foto del mosaico y te mostramos sus coincidencias más cercanas.
                </Typography>
              </Stack>
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setSimilarSourceId(null)
                  setSimilarMatches([])
                }}
              >
                Cerrar panel
              </Button>
            </Stack>

            {similarLoading ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <CircularProgress size={20} />
                <Typography color="text.secondary">Calculando parecidas...</Typography>
              </Stack>
            ) : similarMatches.length === 0 ? (
              <Alert severity="info">No hay fotos suficientemente parecidas a la seleccionada.</Alert>
            ) : (
              <Stack spacing={1.5}>
                {similarMatches.map((match) => (
                  <Paper key={match.photo.id} variant="outlined" sx={{ p: 1.5, borderRadius: 4 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
                    >
                      <img
                        alt={match.photo.name}
                        src={match.photo.thumbnail}
                        style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 16 }}
                      />
                      <Stack spacing={0.75} sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 700 }}>{match.photo.name}</Typography>
                        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                          <Chip
                            icon={<TravelExploreRoundedIcon />}
                            label={`${similarGroupLabels[match.groupType]} · ${Math.round(match.similarityScore * 100)}%`}
                            size="small"
                            variant="outlined"
                          />
                          {typeof match.photo.qualityScore === 'number' ? (
                            <Chip
                              color="primary"
                              label={`Calidad ${Math.round(match.photo.qualityScore * 100)}%`}
                              size="small"
                            />
                          ) : null}
                        </Stack>
                      </Stack>
                      <Button
                        size="small"
                        onClick={() => {
                          openViewer(match.photo.id)
                        }}
                      >
                        Abrir
                      </Button>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            )}
          </Stack>
        </Paper>
      ) : null}

      <PhotoGrid
        hasMore={hasMore}
        onPhotoClick={openViewer}
        onPhotoDelete={(photoId) => {
          void handleDeletePhoto(photoId)
        }}
        onPhotoFindSimilar={(photoId) => {
          void handleFindSimilar(photoId)
        }}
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
