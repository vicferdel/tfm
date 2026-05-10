import AndroidRoundedIcon from '@mui/icons-material/AndroidRounded'
import CloudRoundedIcon from '@mui/icons-material/CloudRounded'
import ColorLensRoundedIcon from '@mui/icons-material/ColorLensRounded'
import { Alert, Button, Grid, Paper, Stack, Switch, Typography } from '@mui/material'

import { useAppStore } from '@/store/appStore'

export function SettingsPage() {
  const colorMode = useAppStore((state) => state.colorMode)
  const toggleColorMode = useAppStore((state) => state.toggleColorMode)

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 6, height: '100%' }}>
          <Stack spacing={2}>
            <ColorLensRoundedIcon color="primary" sx={{ fontSize: 34 }} />
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Apariencia
            </Typography>
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Stack spacing={0.5}>
                <Typography sx={{ fontWeight: 700 }}>
                  Tema {colorMode === 'light' ? 'claro' : 'oscuro'}
                </Typography>
                <Typography color="text.secondary">
                  Persistencia automática con Zustand.
                </Typography>
              </Stack>
              <Switch checked={colorMode === 'dark'} onChange={toggleColorMode} />
            </Stack>
          </Stack>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 6, height: '100%' }}>
          <Stack spacing={2}>
            <AndroidRoundedIcon color="secondary" sx={{ fontSize: 34 }} />
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Empaquetado móvil
            </Typography>
            <Typography color="text.secondary">
              La app móvil usa Capacitor para empaquetar la versión web como APK Android
              y build iOS desde el mismo proyecto.
            </Typography>
            <Button
              href="https://capacitorjs.com/docs/basics/workflow"
              target="_blank"
              variant="contained"
            >
              Guía Capacitor
            </Button>
          </Stack>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 6, height: '100%' }}>
          <Stack spacing={2}>
            <CloudRoundedIcon color="primary" sx={{ fontSize: 34 }} />
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Conectores
            </Typography>
            <Alert severity="info" sx={{ borderRadius: 4 }}>
              Google Photos activo vía OAuth. Dropbox, OneDrive e iCloud quedan
              previstos en tipos, filtros y menú.
            </Alert>
          </Stack>
        </Paper>
      </Grid>
    </Grid>
  )
}
