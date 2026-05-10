import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { NavLink, useLocation } from 'react-router'

import { navigationItems } from '@/data/navigation'
import { useAppStore } from '@/store/appStore'

export function HamburgerMenu() {
  const location = useLocation()
  const menuOpen = useAppStore((state) => state.menuOpen)
  const setMenuOpen = useAppStore((state) => state.setMenuOpen)

  return (
    <>
      <IconButton
        aria-label="Abrir menú"
        color="inherit"
        onClick={() => setMenuOpen(true)}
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
        <MenuRoundedIcon />
      </IconButton>

      <Drawer
        anchor="right"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        slotProps={{
          paper: {
            sx: {
              borderLeft: (theme) =>
                `1px solid ${theme.palette.mode === 'light' ? alpha(theme.palette.primary.dark, 0.14) : theme.palette.divider}`,
            },
          },
        }}
      >
        <Box sx={{ p: 3 }}>
          <Stack
            direction="row"
            sx={{
              mb: 3,
              alignItems: 'flex-start',
              justifyContent: 'space-between',
            }}
          >
            <Box>
              <Typography variant="overline" color="text.secondary">
                Navegación
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                Menú
              </Typography>
            </Box>
            <IconButton aria-label="Cerrar menú" onClick={() => setMenuOpen(false)}>
              <CloseRoundedIcon />
            </IconButton>
          </Stack>

          <List sx={{ p: 0 }}>
            {navigationItems.map((item) => {
              const selected =
                item.path === '/'
                  ? location.pathname === item.path
                  : location.pathname.startsWith(item.path)

              return (
                <ListItemButton
                  key={`${item.label}-${item.description}`}
                  component={NavLink}
                  selected={selected}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  sx={{
                    mb: 1,
                    borderRadius: 4,
                    alignItems: 'flex-start',
                    px: 2,
                    py: 1.5,
                    bgcolor: (theme) =>
                      selected
                        ? alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.14 : 0.18)
                        : 'transparent',
                    border: (theme) =>
                      `1px solid ${selected ? alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.22 : 0.18) : 'transparent'}`,
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 44 }}>
                    <item.icon color={selected ? 'primary' : 'inherit'} />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    secondary={item.description}
                    slotProps={{
                      primary: {
                        sx: {
                          fontWeight: 700,
                        },
                      },
                    }}
                  />
                </ListItemButton>
              )
            })}
          </List>
        </Box>
      </Drawer>
    </>
  )
}
