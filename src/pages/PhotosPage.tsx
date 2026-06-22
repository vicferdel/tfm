import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded'
import TravelExploreRoundedIcon from '@mui/icons-material/TravelExploreRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Slider,
  Stack,
  Typography,
} from '@mui/material'
import { useCallback, useEffect, useState } from 'react'

import { ConfirmationDialog } from '@/components/ConfirmationDialog'
import { FiltersPanel } from '@/components/FiltersPanel'
import { PhotoGrid } from '@/components/PhotoGrid'
import { PhotoViewerModal } from '@/components/PhotoViewerModal'
import { SearchBar } from '@/components/SearchBar'
import { UploadPanel } from '@/components/UploadPanel'
import { useFilteredPhotos } from '@/hooks/useFilteredPhotos'
import { useInfinitePhotos } from '@/hooks/useInfinitePhotos'
import {
  deletePhoto,
  deletePhotos,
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

type PhotoDialogState =
  | {
      kind: 'delete'
      photoId: string
      photoName: string
    }
  | {
      kind: 'rebuild'
    }
  | {
      kind: 'bulk_delete'
      photoIds: string[]
      photoCount: number
    }
  | {
      kind: 'delete_all'
      photoIds: string[]
      photoCount: number
    }
  | null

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
  const [loadingPhotos, setLoadingPhotos] = useState(true)
  const [dialogState, setDialogState] = useState<PhotoDialogState>(null)
  const [dialogLoading, setDialogLoading] = useState(false)
  const [mosaicColumns, setMosaicColumns] = useState(4)
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([])

  const loadPhotos = useCallback(async () => {
    try {
      setLoadingPhotos(true)
      setError(null)
      setPhotos(await fetchPhotos())
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar las fotos.')
    } finally {
      setLoadingPhotos(false)
    }
  }, [])

  useEffect(() => {
    void loadPhotos()
  }, [loadPhotos])

  const filteredPhotos = useFilteredPhotos(photos, filters)
  const { hasMore, sentinelRef, visibleItems } = useInfinitePhotos(filteredPhotos)
  const selectedSimilarityPhoto = photos.find((photo) => photo.id === similarSourceId)

  const handleDeletePhoto = useCallback(
    (photoId: string) => {
      const photo = photos.find((item) => item.id === photoId)
      if (!photo) {
        return
      }
      setDialogState({ kind: 'delete', photoId, photoName: photo.name })
    },
    [photos],
  )

  const togglePhotoSelection = useCallback((photoId: string) => {
    setSelectedPhotoIds((current) =>
      current.includes(photoId)
        ? current.filter((currentId) => currentId !== photoId)
        : [...current, photoId],
    )
  }, [])

  const handleBulkDelete = useCallback(() => {
    if (selectedPhotoIds.length === 0) {
      return
    }
    setDialogState({
      kind: 'bulk_delete',
      photoIds: selectedPhotoIds,
      photoCount: selectedPhotoIds.length,
    })
  }, [selectedPhotoIds])

  const handleDeleteAll = useCallback(() => {
    if (photos.length === 0) {
      return
    }
    setDialogState({
      kind: 'delete_all',
      photoIds: photos.map((photo) => photo.id),
      photoCount: photos.length,
    })
  }, [photos])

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

  const handleRebuildSimilarity = useCallback(() => {
    setDialogState({ kind: 'rebuild' })
  }, [])

  const handleConfirmDialog = useCallback(async () => {
    if (!dialogState) {
      return
    }

    try {
      setDialogLoading(true)
      setActionMessage(null)
      setError(null)

      if (dialogState.kind === 'delete') {
        await deletePhoto(dialogState.photoId)
        if (similarSourceId === dialogState.photoId) {
          setSimilarSourceId(null)
          setSimilarMatches([])
        } else {
          setSimilarMatches((current) =>
            current.filter((item) => item.photo.id !== dialogState.photoId),
          )
        }
        await loadPhotos()
        setActionMessage(`Foto borrada: ${dialogState.photoName}`)
      } else if (dialogState.kind === 'bulk_delete' || dialogState.kind === 'delete_all') {
        const response = await deletePhotos(dialogState.photoIds)
        if (similarSourceId && dialogState.photoIds.includes(similarSourceId)) {
          setSimilarSourceId(null)
          setSimilarMatches([])
        } else {
          setSimilarMatches((current) =>
            current.filter((item) => !dialogState.photoIds.includes(item.photo.id)),
          )
        }
        await loadPhotos()
        setSelectedPhotoIds([])
        setActionMessage(
          dialogState.kind === 'delete_all'
            ? `Se borraron todas las fotos (${response.deleted_count}).`
            : response.message,
        )
      } else {
        setRebuildingSimilarity(true)
        const response = await rebuildSimilarityGroups()
        await loadPhotos()
        if (similarSourceId) {
          setSimilarMatches(await fetchSimilarPhotos(similarSourceId))
        }
        setActionMessage(response.message)
      }

      setDialogState(null)
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : dialogState.kind === 'delete'
            ? 'No se pudo borrar la foto.'
            : 'No se pudo recalcular la similitud.',
      )
    } finally {
      setDialogLoading(false)
      setRebuildingSimilarity(false)
    }
  }, [dialogState, loadPhotos, similarSourceId])

  return (
    <Stack spacing={3}>
      <UploadPanel onUploaded={loadPhotos} photosCount={photos.length} />

      {error ? <Alert severity="error">{error}</Alert> : null}
      {actionMessage ? <Alert severity="success">{actionMessage}</Alert> : null}
      {loadingPhotos ? <CircularProgress size={20} sx={{ alignSelf: 'center' }} /> : null}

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
              {selectedPhotoIds.length > 0 ? (
                <Chip color="warning" label={`${selectedPhotoIds.length} seleccionadas`} />
              ) : null}
              <Chip
                icon={<TuneRoundedIcon />}
                label="Análisis remoto + scroll infinito"
                variant="outlined"
              />
              <Button
                color="error"
                disabled={photos.length === 0}
                size="small"
                variant="outlined"
                onClick={handleDeleteAll}
              >
                Borrar todo
              </Button>
              <Button
                color="error"
                disabled={selectedPhotoIds.length === 0}
                size="small"
                startIcon={<DeleteSweepRoundedIcon />}
                variant="contained"
                onClick={handleBulkDelete}
              >
                Borrar seleccion
              </Button>
              {selectedPhotoIds.length > 0 ? (
                <Button
                  color="inherit"
                  size="small"
                  variant="text"
                  onClick={() => {
                    setSelectedPhotoIds([])
                  }}
                >
                  Limpiar seleccion
                </Button>
              ) : null}
              <Button
                size="small"
                startIcon={
                  rebuildingSimilarity ? <CircularProgress color="inherit" size={16} /> : <AutorenewRoundedIcon />
                }
                variant="outlined"
                onClick={handleRebuildSimilarity}
              >
                Recalcular similitud
              </Button>
            </Stack>
          </Stack>

          <SearchBar />
          <FiltersPanel />
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 5,
            }}
          >
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              sx={{ alignItems: { xs: 'stretch', md: 'center' } }}
            >
              <Box sx={{ minWidth: { md: 180 } }}>
                <Typography sx={{ fontWeight: 700 }}>Columnas del mosaico</Typography>
                <Typography variant="body2" color="text.secondary">
                  Ajusta cuántas fotos quieres ver por fila.
                </Typography>
              </Box>
              <Box sx={{ flex: 1, px: { md: 1 } }}>
                <Slider
                  aria-label="Columnas del mosaico"
                  marks
                  max={6}
                  min={2}
                  step={1}
                  value={mosaicColumns}
                  valueLabelDisplay="auto"
                  onChange={(_, value) => {
                    setMosaicColumns(Number(value))
                  }}
                />
              </Box>
              <Chip
                color="primary"
                label={`${mosaicColumns} columnas`}
                sx={{ alignSelf: { xs: 'flex-start', md: 'center' } }}
              />
            </Stack>
          </Paper>
        </Stack>
      </Paper>

      <PhotoGrid
        columns={mosaicColumns}
        hasMore={hasMore}
        selectedPhotoIds={selectedPhotoIds}
        onPhotoClick={openViewer}
        onPhotoDelete={handleDeletePhoto}
        onPhotoFindSimilar={(photoId) => {
          void handleFindSimilar(photoId)
        }}
        onTogglePhotoSelect={togglePhotoSelection}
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

      <Dialog
        fullWidth
        maxWidth="md"
        open={selectedSimilarityPhoto !== undefined}
        onClose={() => {
          setSimilarSourceId(null)
          setSimilarMatches([])
        }}
      >
        {similarLoading ? <CircularProgress size={20} sx={{ position: 'absolute', top: 18, right: 24 }} /> : null}
        {selectedSimilarityPhoto ? (
          <>
            <DialogTitle sx={{ pb: 1, pr: 7 }}>
              <Stack spacing={0.5}>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  Fotos parecidas a {selectedSimilarityPhoto.name}
                </Typography>
                <Typography color="text.secondary">
                  Coincidencias visuales calculadas por el backend para esta foto.
                </Typography>
              </Stack>
              <IconButton
                aria-label="Cerrar modal de fotos parecidas"
                sx={{ position: 'absolute', right: 16, top: 16 }}
                onClick={() => {
                  setSimilarSourceId(null)
                  setSimilarMatches([])
                }}
              >
                <CloseRoundedIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent sx={{ pb: 3 }}>
              {similarLoading ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', py: 2 }}>
                  <CircularProgress size={20} />
                  <Typography color="text.secondary">Calculando parecidas...</Typography>
                </Stack>
              ) : similarMatches.length === 0 ? (
                <Alert severity="info">No hay fotos suficientemente parecidas a la seleccionada.</Alert>
              ) : (
                <Stack spacing={1.5}>
                  {similarMatches.map((match, index) => (
                    <Stack key={match.photo.id} spacing={1}>
                      {match.groupType === 'related' &&
                      (index === 0 || similarMatches[index - 1]?.groupType !== 'related') ? (
                        <Typography color="text.secondary" sx={{ fontWeight: 800, pt: 1 }}>
                          Relacionadas
                        </Typography>
                      ) : null}
                      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 4 }}>
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1.5}
                          sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
                        >
                          <Box
                            component="img"
                            alt={match.photo.name}
                            src={match.photo.thumbnail}
                            sx={{
                              width: 132,
                              height: 132,
                              flexShrink: 0,
                              overflow: 'hidden',
                              borderRadius: 3,
                              objectFit: 'cover',
                              border: '1px solid',
                              borderColor: 'divider',
                            }}
                          />
                          <Stack spacing={0.9} sx={{ flex: 1, minWidth: 0 }}>
                            <Stack
                              direction={{ xs: 'column', md: 'row' }}
                              spacing={1}
                              sx={{ alignItems: { xs: 'flex-start', md: 'center' } }}
                            >
                              <Typography sx={{ flex: 1, fontWeight: 700 }} noWrap>
                                {match.photo.name}
                              </Typography>
                              <Button
                                size="small"
                                sx={{ alignSelf: { xs: 'flex-start', md: 'center' } }}
                                onClick={() => {
                                  openViewer(match.photo.id)
                                }}
                              >
                                Abrir
                              </Button>
                            </Stack>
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
                        </Stack>
                      </Paper>
                    </Stack>
                  ))}
                </Stack>
              )}
            </DialogContent>
          </>
        ) : null}
      </Dialog>

      <ConfirmationDialog
        cancelLabel="Seguir revisando"
        confirmColor={dialogState?.kind === 'rebuild' ? 'primary' : 'error'}
        confirmLabel={
          dialogState?.kind === 'delete'
            ? 'Borrar foto'
            : dialogState?.kind === 'bulk_delete'
              ? 'Borrar seleccion'
              : dialogState?.kind === 'delete_all'
                ? 'Borrar todo'
              : 'Recalcular'
        }
        description={
          dialogState?.kind === 'delete'
            ? `Se eliminará "${dialogState.photoName}" del sistema y de los resultados de similitud.`
            : dialogState?.kind === 'bulk_delete'
              ? `Se eliminarán ${dialogState.photoCount} fotos seleccionadas del sistema y de los resultados de similitud.`
              : dialogState?.kind === 'delete_all'
                ? `Se eliminarán todas las fotos cargadas (${dialogState.photoCount}) del sistema y de los resultados de similitud.`
            : 'Se recalcularán los vecinos y grupos de similitud para todas las fotos listas.'
        }
        loading={dialogLoading}
        open={dialogState !== null}
        progressLabel={
          dialogState?.kind === 'delete'
            ? 'Borrando foto y actualizando relaciones...'
            : dialogState?.kind === 'bulk_delete'
              ? 'Borrando fotos seleccionadas y actualizando relaciones...'
              : dialogState?.kind === 'delete_all'
                ? 'Borrando todas las fotos y actualizando relaciones...'
            : 'Recalculando similitud en el backend...'
        }
        title={
          dialogState?.kind === 'delete'
            ? 'Confirmar borrado'
            : dialogState?.kind === 'bulk_delete'
              ? 'Confirmar borrado multiple'
              : dialogState?.kind === 'delete_all'
                ? 'Confirmar borrado total'
            : 'Confirmar recálculo de similitud'
        }
        onClose={() => {
          if (!dialogLoading) {
            setDialogState(null)
          }
        }}
        onConfirm={() => {
          void handleConfirmDialog()
        }}
      />
    </Stack>
  )
}
