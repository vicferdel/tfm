import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded'
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded'
import Masonry from '@mui/lab/Masonry'
import { Box, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import type { RefObject } from 'react'

import { PhotoCard } from '@/components/PhotoCard'
import type { PhotoItem } from '@/types/photo'

interface PhotoGridProps {
  photos: PhotoItem[]
  hasMore: boolean
  columns: number
  selectedPhotoIds: string[]
  onPhotoClick: (photoId: string) => void
  onPhotoDelete: (photoId: string) => void
  onPhotoFindSimilar: (photoId: string) => void
  onTogglePhotoSelect: (photoId: string) => void
  sentinelRef: RefObject<HTMLDivElement | null>
}

export function PhotoGrid({
  photos,
  hasMore,
  columns,
  selectedPhotoIds,
  onPhotoClick,
  onPhotoDelete,
  onPhotoFindSimilar,
  onTogglePhotoSelect,
  sentinelRef,
}: PhotoGridProps) {
  if (photos.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          p: 5,
          borderRadius: 6,
          textAlign: 'center',
        }}
      >
        <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
          <PhotoLibraryRoundedIcon color="primary" sx={{ fontSize: 44 }} />
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Aún no hay fotos para mostrar
          </Typography>
          <Typography color="text.secondary">
            Importa imágenes desde archivos, carpetas del sistema o Google Photos para construir el mosaico.
          </Typography>
        </Stack>
      </Paper>
    )
  }

  return (
    <Box>
      <Masonry
        columns={{
          xs: 1,
          sm: Math.max(1, columns - 1),
          md: columns,
          lg: columns,
        }}
        spacing={2}
      >
        {photos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            isSelected={selectedPhotoIds.includes(photo.id)}
            selectionMode={selectedPhotoIds.length > 0}
            onClick={onPhotoClick}
            onDelete={onPhotoDelete}
            onFindSimilar={onPhotoFindSimilar}
            onToggleSelect={onTogglePhotoSelect}
          />
        ))}
      </Masonry>

      <Stack
        ref={sentinelRef}
        spacing={1}
        sx={{ py: 4, alignItems: 'center' }}
      >
        {hasMore ? (
          <>
            <CircularProgress size={28} />
            <Typography variant="body2" color="text.secondary">
              Cargando más miniaturas...
            </Typography>
          </>
        ) : (
          <>
            <AutoAwesomeRoundedIcon color="secondary" />
            <Typography variant="body2" color="text.secondary">
              Fin del mosaico actual.
            </Typography>
          </>
        )}
      </Stack>
    </Box>
  )
}
