import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { Alert, Chip, Grid, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'

import { fetchSimilarityGroups } from '@/services/api'
import type { SimilarityGroup } from '@/types/photo'
import { formatPhotoDate } from '@/utils/formatters'

const groupLabels = {
  duplicate: 'Duplicado casi exacto',
  similar: 'Muy similar',
  related: 'Relacionada',
} as const

export function SimilarityGroupsPage() {
  const [groups, setGroups] = useState<SimilarityGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadGroups = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      setGroups(await fetchSimilarityGroups())
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los grupos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadGroups()
  }, [loadGroups])

  return (
    <Stack spacing={3}>
      {loading ? <LinearProgress /> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      {groups.length === 0 && !loading ? (
        <Paper variant="outlined" sx={{ p: 5, borderRadius: 6, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Todavía no hay grupos similares
          </Typography>
          <Typography color="text.secondary">
            Sube fotos y espera a que el backend termine el análisis de embeddings.
          </Typography>
        </Paper>
      ) : null}

      {groups.map((group) => (
        <Paper key={group.id} variant="outlined" sx={{ p: 2.5, borderRadius: 6 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {groupLabels[group.groupType]}
              </Typography>
              <Chip color="primary" label={`${group.items.length} fotos`} />
            </Stack>

            <Grid container spacing={2}>
              {group.items.map((item) => (
                <Grid key={item.photo.id} size={{ xs: 12, md: 6, lg: 4 }}>
                  <Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 5, height: '100%' }}>
                    <img
                      alt={item.photo.name}
                      src={item.photo.thumbnail}
                      style={{ display: 'block', width: '100%', height: 220, objectFit: 'cover' }}
                    />
                    <Stack spacing={1} sx={{ p: 2 }}>
                      <Typography sx={{ fontWeight: 700 }}>{item.photo.name}</Typography>
                      <Typography color="text.secondary" variant="body2">
                        {formatPhotoDate(item.photo.createdAt)}
                      </Typography>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                        <Chip
                          label={`Similitud ${Math.round(item.similarityScore * 100)}%`}
                          size="small"
                          variant="outlined"
                        />
                        {typeof item.photo.qualityScore === 'number' ? (
                          <Chip label={`Calidad ${Math.round(item.photo.qualityScore * 100)}%`} size="small" />
                        ) : null}
                        {item.isRecommendedKeep ? (
                          <Chip
                            color="success"
                            icon={<CheckCircleRoundedIcon />}
                            label="Recomendada"
                            size="small"
                          />
                        ) : null}
                      </Stack>
                    </Stack>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Stack>
        </Paper>
      ))}
    </Stack>
  )
}
