import { Box, Container } from '@mui/material'
import { Outlet } from 'react-router'

import { Header } from '@/components/Header'

export function AppLayout() {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        background: (theme) =>
          theme.palette.mode === 'light'
            ? 'radial-gradient(circle at top left, rgba(255,166,121,0.16), transparent 28%), radial-gradient(circle at top right, rgba(39,138,124,0.14), transparent 25%), linear-gradient(180deg, #f7f9fc 0%, #eef2f8 100%)'
            : 'radial-gradient(circle at top left, rgba(95,209,191,0.18), transparent 24%), radial-gradient(circle at top right, rgba(255,166,121,0.12), transparent 24%), linear-gradient(180deg, #091017 0%, #0d151d 100%)',
      }}
    >
      <Header />
      <Container
        maxWidth="xl"
        sx={{
          pb: 6,
          pt: { xs: 11, md: 12 },
        }}
      >
        <Outlet />
      </Container>
    </Box>
  )
}
