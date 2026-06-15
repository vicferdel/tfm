import CollectionsBookmarkRoundedIcon from '@mui/icons-material/CollectionsBookmarkRounded'
import DeviceHubRoundedIcon from '@mui/icons-material/DeviceHubRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { fetchPhotos } from '@/services/api'
import { useAppStore } from '@/store/appStore'
import type { PhotoItem } from '@/types/photo'
import { buildAlbumSummaries } from '@/utils/photos'

export function AlbumsPage() {
  const navigate = useNavigate()
  const setFilter = useAppStore((state) => state.setFilter)
  const [photos, setPhotos] = useState<PhotoItem[]>([])

  useEffect(() => {
    void fetchPhotos()
      .then(setPhotos)
      .catch(() => {
        setPhotos([])
      })
  }, [])

  const albums = buildAlbumSummaries(photos)

  if (albums.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          p: 5,
          borderRadius: 6,
          textAlign: 'center',
        }}
      >
        <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
          <CollectionsBookmarkRoundedIcon color="primary" sx={{ fontSize: 42 }} />
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            No hay álbumes todavía
          </Typography>
          <Typography color="text.secondary">
            Los álbumes se generan automáticamente por origen y mes de captura.
          </Typography>
          <Button
            onClick={() => {
              void navigate('/photos')
            }}
            variant="contained"
          >
            Ir a Mis Fotos
          </Button>
        </Stack>
      </Paper>
    )
  }

  return (
    <Grid container spacing={2}>
      {albums.map((album) => (
        <Grid key={album.id} size={{ xs: 12, sm: 6, lg: 4 }}>
          <Paper
            variant="outlined"
            sx={{
              overflow: 'hidden',
              borderRadius: 6,
            }}
          >
            <Box
              component="img"
              src={album.cover}
              alt={album.title}
              sx={{
                width: '100%',
                height: 220,
                objectFit: 'cover',
              }}
            />
            <Stack spacing={1} sx={{ p: 2.25 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {album.title}
              </Typography>
              <Typography color="text.secondary">
                {album.subtitle} · {album.count} fotos
              </Typography>
              <Button
                endIcon={<OpenInNewRoundedIcon />}
                onClick={() => {
                  setFilter('source', album.source)
                  void navigate('/photos')
                }}
                variant="outlined"
              >
                Abrir selección
              </Button>
            </Stack>
          </Paper>
        </Grid>
      ))}

      <Grid size={{ xs: 12 }}>
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 6 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <DeviceHubRoundedIcon color="primary" />
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Detección de similitud
              </Typography>
            </Stack>
            <Typography color="text.secondary">
              Los álbumes siguen siendo una vista cronológica. La revisión de duplicados vive en la sección de grupos similares.
            </Typography>
            <Button
              endIcon={<OpenInNewRoundedIcon />}
              onClick={() => {
                void navigate('/similar-groups')
              }}
              variant="contained"
            >
              Abrir grupos similares
            </Button>
          </Stack>
        </Paper>
      </Grid>
    </Grid>
  )
}
