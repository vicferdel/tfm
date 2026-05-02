import type { PaletteMode } from '@mui/material'
import { alpha, createTheme } from '@mui/material/styles'

export function createAppTheme(mode: PaletteMode) {
  const isLight = mode === 'light'

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isLight ? '#1f7a6d' : '#5fd1bf',
        light: isLight ? '#63a89f' : '#8be6d8',
        dark: isLight ? '#145248' : '#1f7a6d',
        contrastText: '#ffffff',
      },
      secondary: {
        main: isLight ? '#ff9b55' : '#ffb784',
        light: '#ffcba7',
        dark: '#d57839',
        contrastText: '#1b1b1b',
      },
      background: {
        default: isLight ? '#eef2f8' : '#0b1117',
        paper: isLight ? '#ffffff' : '#121b24',
      },
      text: {
        primary: isLight ? '#15202b' : '#f4f7fb',
        secondary: isLight ? '#5b6879' : '#9eb0c2',
      },
      divider: alpha(isLight ? '#16323f' : '#c8d3df', isLight ? 0.12 : 0.08),
    },
    shape: {
      borderRadius: 2,
    },
    typography: {
      fontFamily: '"Manrope Variable", "Manrope", sans-serif',
      h1: {
        fontSize: 'clamp(2.75rem, 6vw, 4.75rem)',
        fontWeight: 800,
        lineHeight: 0.96,
      },
      h2: {
        fontSize: 'clamp(2rem, 4vw, 3rem)',
        fontWeight: 800,
      },
      h3: {
        fontWeight: 700,
      },
      h4: {
        fontWeight: 700,
      },
      h5: {
        fontWeight: 700,
      },
      button: {
        fontWeight: 700,
        textTransform: 'none',
      },
    },
    components: {
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            boxShadow: 'none',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backdropFilter: 'blur(14px)',
            backgroundImage: 'none',
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 10,
            paddingInline: 18,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            width: 320,
            borderTopLeftRadius: 16,
            borderBottomLeftRadius: 16,
            backgroundImage: isLight
              ? 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(244,248,252,0.98) 100%)'
              : 'linear-gradient(180deg, rgba(17,26,36,0.98) 0%, rgba(11,17,23,0.98) 100%)',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 999,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
    },
  })
}
