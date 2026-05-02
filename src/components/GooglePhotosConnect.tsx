import CloudSyncRoundedIcon from '@mui/icons-material/CloudSyncRounded'
import { Alert, Button, Stack, Typography } from '@mui/material'
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google'
import { useState } from 'react'

import { GOOGLE_PHOTOS_SCOPE, importGooglePhotos } from '@/services/googlePhotos'
import { useAppStore } from '@/store/appStore'

function GooglePhotosButton() {
  const addPhotos = useAppStore((state) => state.addPhotos)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleGoogleSuccess(tokenResponse: { access_token: string }) {
    try {
      setIsLoading(true)
      setError(null)
      const photos = await importGooglePhotos(tokenResponse.access_token)
      addPhotos(photos)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'No fue posible importar las fotos.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const login = useGoogleLogin({
    scope: GOOGLE_PHOTOS_SCOPE,
    onSuccess: (tokenResponse) => {
      void handleGoogleSuccess(tokenResponse)
    },
    onError: () => {
      setError('El acceso a Google Photos fue cancelado o rechazado.')
    },
  })

  return (
    <Stack spacing={1.25}>
      <Button
        fullWidth
        color="secondary"
        startIcon={<CloudSyncRoundedIcon />}
        variant="contained"
        onClick={() => {
          login()
        }}
      >
        {isLoading ? 'Importando desde Google Photos...' : 'Conectar Google Photos'}
      </Button>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Typography variant="caption" color="text.secondary">
        Requiere `VITE_GOOGLE_CLIENT_ID` y la Google Photos Library API habilitada.
      </Typography>
    </Stack>
  )
}

export function GooglePhotosConnect() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

  if (!clientId) {
    return (
      <Alert severity="info" sx={{ borderRadius: 4 }}>
        Configura `VITE_GOOGLE_CLIENT_ID` para activar la importación OAuth de Google Photos.
      </Alert>
    )
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <GooglePhotosButton />
    </GoogleOAuthProvider>
  )
}
