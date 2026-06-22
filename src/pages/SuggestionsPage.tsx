import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded'
import OpenInFullRoundedIcon from '@mui/icons-material/OpenInFullRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import { useCallback, useEffect, useState } from 'react'

import { ConfirmationDialog } from '@/components/ConfirmationDialog'
import { fetchDeletionSuggestions, reanalyzePhoto, submitPhotoDecision } from '@/services/api'
import type { DecisionType, DeletionSuggestion } from '@/types/photo'

type SuggestionDialogState =
  | {
      kind: 'decision'
      photoId: string
      photoName: string
      decisionType: DecisionType
    }
  | {
      kind: 'reanalyze'
      photoId: string
      photoName: string
    }
  | null

const decisionLabels: Record<DecisionType, string> = {
  keep: 'Conservar',
  suggest_delete: 'Marcar para eliminar',
  ignore: 'Ignorar',
}

export function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<DeletionSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null)
  const [dialogState, setDialogState] = useState<SuggestionDialogState>(null)
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<string | null>(null)

  const loadSuggestions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      setSuggestions(await fetchDeletionSuggestions())
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'No se pudieron cargar las sugerencias.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSuggestions()
  }, [loadSuggestions])

  const selectedSuggestion =
    suggestions.find((suggestion) => suggestion.id === selectedSuggestionId) ?? null

  const handleDecision = useCallback(
    (photoId: string, decisionType: DecisionType) => {
      const suggestion = suggestions.find((item) => item.photo.id === photoId)
      if (!suggestion) {
        return
      }
      setDialogState({
        kind: 'decision',
        photoId,
        photoName: suggestion.photo.name,
        decisionType,
      })
    },
    [suggestions],
  )

  const handleReanalyze = useCallback(
    (photoId: string) => {
      const suggestion = suggestions.find((item) => item.photo.id === photoId)
      if (!suggestion) {
        return
      }
      setDialogState({
        kind: 'reanalyze',
        photoId,
        photoName: suggestion.photo.name,
      })
    },
    [suggestions],
  )

  const handleConfirmDialog = useCallback(async () => {
    if (!dialogState) {
      return
    }

    try {
      setBusyPhotoId(dialogState.photoId)
      setError(null)
      if (dialogState.kind === 'decision') {
        await submitPhotoDecision(dialogState.photoId, dialogState.decisionType)
      } else {
        await reanalyzePhoto(dialogState.photoId)
      }
      await loadSuggestions()
      setSelectedSuggestionId(null)
      setDialogState(null)
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : dialogState.kind === 'decision'
            ? 'No se pudo guardar la decisión.'
            : 'No se pudo reanalizar la foto.',
      )
    } finally {
      setBusyPhotoId(null)
    }
  }, [dialogState, loadSuggestions])

  return (
    <Stack spacing={3}>
      {loading ? <LinearProgress /> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      {suggestions.length === 0 && !loading ? (
        <Paper variant="outlined" sx={{ p: 5, borderRadius: 6, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            No hay sugerencias activas
          </Typography>
          <Typography color="text.secondary">
            Cuando existan fotos duplicadas o muy parecidas con peor calidad aparecerán aquí.
          </Typography>
        </Paper>
      ) : null}

      <Grid container spacing={2}>
        {suggestions.map((suggestion) => (
          <Grid key={suggestion.id} size={{ xs: 12 }}>
            <Paper variant="outlined" sx={{ borderRadius: 6, overflow: 'hidden', height: '100%' }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ p: 2.5, alignItems: { xs: 'flex-start', sm: 'center' } }}
              >
                <Paper
                  component="img"
                  elevation={0}
                  alt={suggestion.photo.name}
                  src={suggestion.photo.thumbnail}
                  sx={{
                    width: 132,
                    height: 132,
                    flexShrink: 0,
                    overflow: 'hidden',
                    borderRadius: 4,
                    objectFit: 'cover',
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                />

                <Stack spacing={1.25} sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    <Chip color="warning" icon={<DeleteSweepRoundedIcon />} label={suggestion.reasonText} />
                    <Chip label={`Confianza ${Math.round(suggestion.confidence * 100)}%`} variant="outlined" />
                  </Stack>

                  <Typography noWrap variant="h6" sx={{ fontWeight: 800 }}>
                    {suggestion.photo.name}
                  </Typography>
                  <Typography color="text.secondary">
                    La imagen queda solo marcada para revisión manual. No se elimina automáticamente.
                  </Typography>
                </Stack>

                <Button
                  endIcon={<OpenInFullRoundedIcon />}
                  sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
                  variant="contained"
                  onClick={() => {
                    setSelectedSuggestionId(suggestion.id)
                  }}
                >
                  Abrir sugerencia
                </Button>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Dialog
        fullWidth
        maxWidth="md"
        open={selectedSuggestion !== null}
        onClose={() => {
          if (!busyPhotoId) {
            setSelectedSuggestionId(null)
          }
        }}
      >
        {selectedSuggestion && busyPhotoId === selectedSuggestion.photo.id ? (
          <LinearProgress />
        ) : null}
        {selectedSuggestion ? (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Chip
                    color="warning"
                    icon={<DeleteSweepRoundedIcon />}
                    label={selectedSuggestion.reasonText}
                  />
                  <Chip
                    label={`Confianza ${Math.round(selectedSuggestion.confidence * 100)}%`}
                    variant="outlined"
                  />
                </Stack>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  {selectedSuggestion.photo.name}
                </Typography>
              </Stack>
            </DialogTitle>
            <DialogContent sx={{ pb: 3 }}>
              <Stack spacing={2.5}>
                <img
                  alt={selectedSuggestion.photo.name}
                  src={selectedSuggestion.photo.thumbnail}
                  style={{ display: 'block', width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 24 }}
                />

                <Typography color="text.secondary">
                  La imagen queda solo marcada para revisión manual. No se elimina automáticamente.
                </Typography>

                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.25}>
                  <Button
                    color="success"
                    disabled={busyPhotoId === selectedSuggestion.photo.id}
                    fullWidth
                    startIcon={<TaskAltRoundedIcon />}
                    variant="contained"
                    onClick={() => {
                      handleDecision(selectedSuggestion.photo.id, 'keep')
                    }}
                  >
                    Conservar
                  </Button>
                  <Button
                    color="warning"
                    disabled={busyPhotoId === selectedSuggestion.photo.id}
                    fullWidth
                    startIcon={<DeleteSweepRoundedIcon />}
                    variant="outlined"
                    onClick={() => {
                      handleDecision(selectedSuggestion.photo.id, 'suggest_delete')
                    }}
                  >
                    Marcar para eliminar
                  </Button>
                  <Button
                    disabled={busyPhotoId === selectedSuggestion.photo.id}
                    fullWidth
                    startIcon={<VisibilityOffRoundedIcon />}
                    variant="text"
                    onClick={() => {
                      handleDecision(selectedSuggestion.photo.id, 'ignore')
                    }}
                  >
                    Ignorar
                  </Button>
                  <Button
                    disabled={busyPhotoId === selectedSuggestion.photo.id}
                    fullWidth
                    startIcon={<AutorenewRoundedIcon />}
                    variant="text"
                    onClick={() => {
                      handleReanalyze(selectedSuggestion.photo.id)
                    }}
                  >
                    Reanalizar
                  </Button>
                </Stack>
              </Stack>
            </DialogContent>
          </>
        ) : null}
      </Dialog>

      <ConfirmationDialog
        confirmColor={dialogState?.kind === 'reanalyze' ? 'primary' : 'warning'}
        confirmLabel={
          dialogState?.kind === 'reanalyze'
            ? 'Reanalizar'
            : dialogState?.kind === 'decision'
              ? decisionLabels[dialogState.decisionType]
              : 'Confirmar'
        }
        description={
          dialogState?.kind === 'reanalyze'
            ? `Se enviará "${dialogState.photoName}" de nuevo al backend para recalcular su análisis.`
            : dialogState?.kind === 'decision'
              ? `Se aplicará la acción "${decisionLabels[dialogState.decisionType]}" sobre "${dialogState.photoName}".`
              : ''
        }
        loading={Boolean(dialogState && busyPhotoId === dialogState.photoId)}
        open={dialogState !== null}
        progressLabel={
          dialogState?.kind === 'reanalyze'
            ? 'Solicitando nuevo análisis al backend...'
            : 'Guardando decisión en el backend...'
        }
        title={
          dialogState?.kind === 'reanalyze'
            ? 'Confirmar reanálisis'
            : 'Confirmar decisión'
        }
        onClose={() => {
          if (!busyPhotoId) {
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
