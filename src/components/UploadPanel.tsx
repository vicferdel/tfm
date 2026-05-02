import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded'
import UploadRoundedIcon from '@mui/icons-material/UploadRounded'
import { Alert, Box, Button, Chip, Grid, Paper, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'

import { GooglePhotosConnect } from '@/components/GooglePhotosConnect'
import { importLocalFiles } from '@/services/photoImport'
import { useAppStore } from '@/store/appStore'

export function UploadPanel() {
  const photosCount = useAppStore((state) => state.photos.length)
  const addPhotos = useAppStore((state) => state.addPhotos)
  const [error, setError] = useState<string | null>(null)

  const handleDrop = useCallback(
    (acceptedFiles: File[]) => {
      try {
        setError(null)
        const importedPhotos = importLocalFiles(acceptedFiles)
        addPhotos(importedPhotos)
      } catch (uploadError) {
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : 'No se pudieron importar las imágenes seleccionadas.',
        )
      }
    },
    [addPhotos],
  )

  const { getInputProps, getRootProps, isDragActive, open } = useDropzone({
    accept: {
      'image/*': [],
    },
    multiple: true,
    noClick: true,
    onDrop: (acceptedFiles) => {
      handleDrop(acceptedFiles)
    },
  })

  return (
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, lg: 8 }}>
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2.5, md: 3 },
            borderRadius: 6,
            background: (theme) =>
              `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.18)} 0%, ${alpha(
                theme.palette.secondary.main,
                0.14,
              )} 100%)`,
          }}
        >
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              sx={{
                justifyContent: 'space-between',
                alignItems: {
                  xs: 'flex-start',
                  sm: 'center',
                },
              }}
            >
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  Carga tus fotos
                </Typography>
                <Typography color="text.secondary">
                  Arrastra imágenes, abre la galería del móvil o sincroniza Google
                  Photos.
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Chip label={`${photosCount} fotos en memoria`} color="primary" />
              </Stack>
            </Stack>

            <Box
              {...getRootProps()}
              sx={{
                border: (theme) =>
                  `1.5px dashed ${alpha(theme.palette.primary.main, isDragActive ? 0.9 : 0.35)}`,
                borderRadius: 5,
                p: { xs: 3, md: 4 },
                textAlign: 'center',
                bgcolor: (theme) =>
                  alpha(
                    theme.palette.background.paper,
                    theme.palette.mode === 'light' ? 0.72 : 0.4,
                  ),
                transition: 'transform 180ms ease, border-color 180ms ease',
                transform: isDragActive ? 'scale(1.01)' : 'scale(1)',
              }}
            >
              <input {...getInputProps()} />
              <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
                <UploadRoundedIcon color="primary" sx={{ fontSize: 42 }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {isDragActive
                    ? 'Suelta las imágenes aquí'
                    : 'Arrastra fotos o impórtalas desde tu dispositivo'}
                </Typography>
                <Typography color="text.secondary">
                  Compatible con selección múltiple y galería móvil.
                </Typography>
                <Button
                  startIcon={<AddPhotoAlternateRoundedIcon />}
                  variant="contained"
                  onClick={() => {
                    open()
                  }}
                >
                  Seleccionar fotos
                </Button>
              </Stack>
            </Box>

            {error ? <Alert severity="error">{error}</Alert> : null}
          </Stack>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, lg: 4 }}>
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2.5, md: 3 },
            borderRadius: 6,
            height: '100%',
          }}
        >
          <Stack spacing={2}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Proveedores cloud
            </Typography>
            <GooglePhotosConnect />
            <Alert severity="warning" sx={{ borderRadius: 4 }}>
              Dropbox, OneDrive e iCloud quedan preparados a nivel de arquitectura y
              filtros.
            </Alert>
          </Stack>
        </Paper>
      </Grid>
    </Grid>
  )
}
