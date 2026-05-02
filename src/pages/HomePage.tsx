import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded'
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded'
import ViewQuiltRoundedIcon from '@mui/icons-material/ViewQuiltRounded'
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useNavigate } from 'react-router'

import { useAppStore } from '@/store/appStore'

const featureCards = [
  {
    title: 'Mosaico premium',
    description:
      'Masonry responsive, miniaturas rápidas, tema claro y oscuro y foco móvil.',
    icon: ViewQuiltRoundedIcon,
  },
  {
    title: 'Importación flexible',
    description:
      'Drag and drop, input múltiple y capa OAuth preparada para Google Photos.',
    icon: AutoAwesomeRoundedIcon,
  },
  {
    title: 'Preparada para APK',
    description:
      'Incluye shell Expo con WebView y perfiles EAS para generar APK Android.',
    icon: DarkModeRoundedIcon,
  },
]

export function HomePage() {
  const navigate = useNavigate()
  const totalPhotos = useAppStore((state) => state.photos.length)

  return (
    <Stack spacing={3}>
      <Paper
        sx={{
          p: { xs: 3, md: 4.5 },
          borderRadius: 7,
          overflow: 'hidden',
          position: 'relative',
          background: (theme) =>
            `linear-gradient(140deg, ${alpha(theme.palette.primary.main, 0.92)} 0%, ${alpha(
              theme.palette.secondary.main,
              0.88,
            )} 100%)`,
          color: '#ffffff',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at top right, rgba(255,255,255,0.2), transparent 24%), radial-gradient(circle at bottom left, rgba(255,255,255,0.12), transparent 22%)',
          }}
        />

        <Grid container spacing={3} sx={{ position: 'relative' }}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Stack spacing={2.5}>
              <Typography variant="h1">
                Tus fotos en un mosaico elegante, rápido y listo para móvil.
              </Typography>
              <Typography sx={{ maxWidth: 720, opacity: 0.88 }}>
                Proyecto React + TypeScript con MUI, filtros, visor fullscreen, lazy
                loading e integración preparada para Expo Android.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button
                  color="inherit"
                  endIcon={<ArrowForwardRoundedIcon />}
                  onClick={() => {
                    void navigate('/photos')
                  }}
                  sx={{
                    bgcolor: '#ffffff',
                    color: '#16323f',
                    '&:hover': {
                      bgcolor: '#ffffff',
                    },
                  }}
                  variant="contained"
                >
                  Abrir galería
                </Button>
                <Button
                  color="inherit"
                  onClick={() => {
                    void navigate('/settings')
                  }}
                  sx={{
                    borderColor: alpha('#ffffff', 0.32),
                  }}
                  variant="outlined"
                >
                  Ajustes y shell Expo
                </Button>
              </Stack>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <Paper
                  sx={{
                    p: 2,
                    borderRadius: 5,
                    bgcolor: alpha('#ffffff', 0.12),
                    color: '#ffffff',
                  }}
                >
                  <Typography variant="overline">Fotos cargadas</Typography>
                  <Typography variant="h3">{totalPhotos}</Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <Paper
                  sx={{
                    p: 2,
                    borderRadius: 5,
                    bgcolor: alpha('#ffffff', 0.12),
                    color: '#ffffff',
                  }}
                >
                  <Typography variant="overline">Tema</Typography>
                  <Typography variant="h3">2</Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Paper
                  sx={{
                    p: 2.5,
                    borderRadius: 5,
                    bgcolor: alpha('#ffffff', 0.12),
                    color: '#ffffff',
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Pipeline listo
                  </Typography>
                  <Typography sx={{ opacity: 0.88 }}>
                    Web app optimizada con shell Expo separada para distribuir APK
                    interno mediante EAS Build.
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={2}>
        {featureCards.map((card) => (
          <Grid key={card.title} size={{ xs: 12, md: 4 }}>
            <Paper
              variant="outlined"
              sx={{
                p: 3,
                borderRadius: 6,
                height: '100%',
              }}
            >
              <card.icon color="primary" sx={{ fontSize: 34, mb: 1.5 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                {card.title}
              </Typography>
              <Typography color="text.secondary">{card.description}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Stack>
  )
}
