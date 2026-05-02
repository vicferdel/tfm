import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded'
import { Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'

import { useAppStore } from '@/store/appStore'

const sourceOptions = [
  { value: 'all', label: 'Todos los orígenes' },
  { value: 'local', label: 'Dispositivo' },
  { value: 'google', label: 'Google Photos' },
  { value: 'dropbox', label: 'Dropbox' },
  { value: 'onedrive', label: 'OneDrive' },
  { value: 'icloud', label: 'iCloud' },
] as const

export function FiltersPanel() {
  const filters = useAppStore((state) => state.filters)
  const setFilter = useAppStore((state) => state.setFilter)
  const resetFilters = useAppStore((state) => state.resetFilters)

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 5,
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{
          alignItems: {
            xs: 'stretch',
            md: 'center',
          },
        }}
      >
        <Typography sx={{ minWidth: 110, fontWeight: 700 }}>Filtros</Typography>

        <TextField
          select
          label="Origen"
          value={filters.source}
          onChange={(event) => setFilter('source', event.target.value as typeof filters.source)}
          sx={{ minWidth: { xs: '100%', sm: 220 } }}
        >
          {sourceOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          label="Desde"
          slotProps={{
            inputLabel: {
              shrink: true,
            },
          }}
          type="date"
          value={filters.dateFrom}
          onChange={(event) => setFilter('dateFrom', event.target.value)}
        />

        <TextField
          label="Hasta"
          slotProps={{
            inputLabel: {
              shrink: true,
            },
          }}
          type="date"
          value={filters.dateTo}
          onChange={(event) => setFilter('dateTo', event.target.value)}
        />

        <TextField
          select
          label="Orden"
          value={filters.sortOrder}
          onChange={(event) =>
            setFilter('sortOrder', event.target.value as typeof filters.sortOrder)
          }
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="newest">Más recientes</MenuItem>
          <MenuItem value="oldest">Más antiguas</MenuItem>
        </TextField>

        <Button
          color="secondary"
          startIcon={<FilterAltOffRoundedIcon />}
          variant="contained"
          onClick={resetFilters}
          sx={{ ml: { md: 'auto' } }}
        >
          Limpiar
        </Button>
      </Stack>
    </Paper>
  )
}
