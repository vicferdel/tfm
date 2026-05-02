import { CssBaseline, GlobalStyles, ThemeProvider } from '@mui/material'
import { useMemo } from 'react'

import { AppRouter } from '@/router'
import { useAppStore } from '@/store/appStore'
import { createAppTheme } from '@/theme'

function App() {
  const colorMode = useAppStore((state) => state.colorMode)
  const theme = useMemo(() => createAppTheme(colorMode), [colorMode])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles
        styles={{
          ':root': {
            colorScheme: colorMode,
          },
          body: {
            minWidth: 320,
          },
          '#root': {
            minHeight: '100dvh',
          },
          '*': {
            scrollbarWidth: 'thin',
          },
          '::selection': {
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
          },
        }}
      />
      <AppRouter />
    </ThemeProvider>
  )
}

export default App
