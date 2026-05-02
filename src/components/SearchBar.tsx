import ClearRoundedIcon from '@mui/icons-material/ClearRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import { IconButton, InputAdornment, TextField } from '@mui/material'
import { useEffect, useState } from 'react'

import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useAppStore } from '@/store/appStore'

export function SearchBar() {
  const query = useAppStore((state) => state.filters.query)
  const setQuery = useAppStore((state) => state.setQuery)
  const [value, setValue] = useState(query)
  const debouncedValue = useDebouncedValue(value)

  useEffect(() => {
    setValue(query)
  }, [query])

  useEffect(() => {
    setQuery(debouncedValue)
  }, [debouncedValue, setQuery])

  return (
    <TextField
      fullWidth
      placeholder="Buscar por nombre"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton
                aria-label="Limpiar búsqueda"
                edge="end"
                onClick={() => setValue('')}
              >
                <ClearRoundedIcon />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      }}
    />
  )
}
