import ArchitectureRoundedIcon from '@mui/icons-material/ArchitectureRounded'
import CodeRoundedIcon from '@mui/icons-material/CodeRounded'
import MobileFriendlyRoundedIcon from '@mui/icons-material/MobileFriendlyRounded'
import { Grid, Paper, Stack, Typography } from '@mui/material'

const cards = [
  {
    title: 'Arquitectura limpia',
    body: 'Separación por componentes, páginas, layout, hooks, servicios, store, utilidades, tema y tipos.',
    icon: ArchitectureRoundedIcon,
  },
  {
    title: 'Frontend mantenible',
    body: 'React 19, TypeScript fuerte, React Router 7, Zustand, ESLint flat config y Prettier.',
    icon: CodeRoundedIcon,
  },
  {
    title: 'Movilidad preparada',
    body: 'Shell Expo dedicada para Android con perfiles EAS y WebView orientado a despliegues internos.',
    icon: MobileFriendlyRoundedIcon,
  },
]

export function AboutPage() {
  return (
    <Grid container spacing={2}>
      {cards.map((card) => (
        <Grid key={card.title} size={{ xs: 12, md: 4 }}>
          <Paper variant="outlined" sx={{ p: 3, borderRadius: 6, height: '100%' }}>
            <Stack spacing={1.5}>
              <card.icon color="primary" sx={{ fontSize: 34 }} />
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {card.title}
              </Typography>
              <Typography color="text.secondary">{card.body}</Typography>
            </Stack>
          </Paper>
        </Grid>
      ))}
    </Grid>
  )
}
