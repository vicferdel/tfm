import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import { Button, Paper, Stack, Typography } from '@mui/material'
import { useNavigate } from 'react-router'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 5,
        borderRadius: 6,
        textAlign: 'center',
      }}
    >
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h2">404</Typography>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>
          Ruta no encontrada
        </Typography>
        <Typography color="text.secondary">
          La vista solicitada no existe en esta build.
        </Typography>
        <Button
          startIcon={<ArrowBackRoundedIcon />}
          onClick={() => {
            void navigate('/')
          }}
          variant="contained"
        >
          Volver al inicio
        </Button>
      </Stack>
    </Paper>
  )
}
