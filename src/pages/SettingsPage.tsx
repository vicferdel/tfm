import AndroidRoundedIcon from '@mui/icons-material/AndroidRounded'
import CloudRoundedIcon from '@mui/icons-material/CloudRounded'
import ColorLensRoundedIcon from '@mui/icons-material/ColorLensRounded'
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded'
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
              Shell Expo Android
            </Typography>
            <Typography color="text.secondary">
              El wrapper móvil vive en `expo-shell/` y usa WebView para distribuir la app como APK.
            </Typography>
            <Button href="https://docs.expo.dev/build-reference/apk/" target="_blank" variant="contained">
              Guía EAS APK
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
              Google Photos activo vía OAuth. Dropbox, OneDrive e iCloud quedan previstos en tipos, filtros y menú.
            </Alert>
          </Stack>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 6, height: '100%' }}>
          <Stack spacing={2}>
            <RocketLaunchRoundedIcon color="secondary" sx={{ fontSize: 34 }} />
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Producción
            </Typography>
            <Typography color="text.secondary">
              Lint, Prettier, TypeScript estricto, alias `@/`, lazy loading y grid infinito.
            </Typography>
          </Stack>
        </Paper>
      </Grid>
    </Grid>
  )
}
