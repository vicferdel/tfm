import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import { Alert, Button, Chip, Grid, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'

import { fetchDeletionSuggestions, reanalyzePhoto, submitPhotoDecision } from '@/services/api'
import type { DecisionType, DeletionSuggestion } from '@/types/photo'

export function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<DeletionSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyPhotoId, setBusyPhotoId] = useState<string | null>(null)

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

  const handleDecision = useCallback(
    async (photoId: string, decisionType: DecisionType) => {
      try {
        setBusyPhotoId(photoId)
        await submitPhotoDecision(photoId, decisionType)
        await loadSuggestions()
      } catch (decisionError) {
        setError(
          decisionError instanceof Error ? decisionError.message : 'No se pudo guardar la decisión.'
        )
      } finally {
        setBusyPhotoId(null)
      }
    },
    [loadSuggestions],
  )

  const handleReanalyze = useCallback(
    async (photoId: string) => {
      try {
        setBusyPhotoId(photoId)
        await reanalyzePhoto(photoId)
        await loadSuggestions()
      } catch (reanalyzeError) {
        setError(
          reanalyzeError instanceof Error ? reanalyzeError.message : 'No se pudo reanalizar la foto.'
        )
      } finally {
        setBusyPhotoId(null)
      }
    },
    [loadSuggestions],
  )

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
          <Grid key={suggestion.id} size={{ xs: 12, lg: 6 }}>
            <Paper variant="outlined" sx={{ borderRadius: 6, overflow: 'hidden', height: '100%' }}>
              <img
                alt={suggestion.photo.name}
                src={suggestion.photo.thumbnail}
                style={{ display: 'block', width: '100%', height: 260, objectFit: 'cover' }}
              />
              <Stack spacing={1.5} sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Chip color="warning" icon={<DeleteSweepRoundedIcon />} label={suggestion.reasonText} />
                  <Chip label={`Confianza ${Math.round(suggestion.confidence * 100)}%`} variant="outlined" />
                </Stack>

                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {suggestion.photo.name}
                </Typography>
                <Typography color="text.secondary">
                  La imagen queda solo marcada para revisión manual. No se elimina automáticamente.
                </Typography>

                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.25}>
                  <Button
                    color="success"
                    disabled={busyPhotoId === suggestion.photo.id}
                    startIcon={<TaskAltRoundedIcon />}
                    variant="contained"
                    onClick={() => {
                      void handleDecision(suggestion.photo.id, 'keep')
                    }}
                  >
                    Conservar
                  </Button>
                  <Button
                    color="warning"
                    disabled={busyPhotoId === suggestion.photo.id}
                    startIcon={<DeleteSweepRoundedIcon />}
                    variant="outlined"
                    onClick={() => {
                      void handleDecision(suggestion.photo.id, 'suggest_delete')
                    }}
                  >
                    Marcar para eliminar
                  </Button>
                  <Button
                    disabled={busyPhotoId === suggestion.photo.id}
                    startIcon={<VisibilityOffRoundedIcon />}
                    variant="text"
                    onClick={() => {
                      void handleDecision(suggestion.photo.id, 'ignore')
                    }}
                  >
                    Ignorar
                  </Button>
                  <Button
                    disabled={busyPhotoId === suggestion.photo.id}
                    startIcon={<AutorenewRoundedIcon />}
                    variant="text"
                    onClick={() => {
                      void handleReanalyze(suggestion.photo.id)
                    }}
                  >
                    Reanalizar
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Stack>
  )
}
