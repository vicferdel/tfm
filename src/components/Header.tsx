import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded'
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded'
import {
  AppBar,
  Box,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useLocation } from 'react-router'

import { HamburgerMenu } from '@/components/HamburgerMenu'
import { routeTitles } from '@/data/navigation'
import { useAppStore } from '@/store/appStore'

export function Header() {
  const location = useLocation()
  const colorMode = useAppStore((state) => state.colorMode)
  const toggleColorMode = useAppStore((state) => state.toggleColorMode)

  return (
    <AppBar
      position="fixed"
      sx={{
        backdropFilter: 'blur(18px)',
        borderBottom: (theme) =>
          `1px solid ${theme.palette.mode === 'light' ? alpha(theme.palette.primary.dark, 0.18) : alpha(theme.palette.common.white, 0.06)}`,
        backgroundColor: (theme) =>
          alpha(
            theme.palette.mode === 'light'
              ? theme.palette.background.paper
              : theme.palette.background.default,
            theme.palette.mode === 'light' ? 0.98 : 0.68,
          ),
        boxShadow: (theme) =>
          theme.palette.mode === 'light'
            ? `0 12px 28px ${alpha(theme.palette.primary.dark, 0.12)}`
            : 'none',
      }}
    >
      <Toolbar
        sx={{
          minHeight: 80,
          gap: 2,
        }}
      >
        <Box sx={{ flexGrow: 1 }}>
          <Box
            sx={{
              display: 'inline-flex',
              maxWidth: '100%',
              border: (theme) =>
                `1px solid ${theme.palette.mode === 'light' ? alpha(theme.palette.primary.dark, 0.18) : theme.palette.divider}`,
              bgcolor: (theme) =>
                theme.palette.mode === 'light'
                  ? alpha(theme.palette.primary.main, 0.12)
                  : alpha(theme.palette.background.paper, 0.42),
              px: 1.5,
              py: 0.75,
              borderRadius: 1.5,
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 800,
                color: (theme) =>
                  theme.palette.mode === 'light'
                    ? theme.palette.primary.dark
                    : theme.palette.text.primary,
              }}
            >
              {routeTitles[location.pathname] ?? 'Galería Premium'}
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton
            aria-label="Cambiar tema"
            color="inherit"
            onClick={toggleColorMode}
            sx={{
              border: (theme) =>
                `1px solid ${theme.palette.mode === 'light' ? alpha(theme.palette.primary.dark, 0.18) : theme.palette.divider}`,
              bgcolor: (theme) =>
                theme.palette.mode === 'light'
                  ? alpha(theme.palette.primary.main, 0.08)
                  : alpha(theme.palette.background.paper, 0.7),
              color: (theme) =>
                theme.palette.mode === 'light'
                  ? theme.palette.primary.dark
                  : theme.palette.text.primary,
            }}
          >
            {colorMode === 'light' ? <DarkModeRoundedIcon /> : <LightModeRoundedIcon />}
          </IconButton>
          <HamburgerMenu />
        </Stack>
      </Toolbar>
    </AppBar>
  )
}
