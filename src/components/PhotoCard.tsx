import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import { Box, Card, CardActionArea, Chip, Skeleton, Stack, Typography } from '@mui/material'
import { useState } from 'react'

import type { PhotoItem } from '@/types/photo'
import { formatPhotoDate, getSourceLabel } from '@/utils/formatters'

interface PhotoCardProps {
  photo: PhotoItem
  onClick: (photoId: string) => void
}

export function PhotoCard({ photo, onClick }: PhotoCardProps) {
  const [loaded, setLoaded] = useState(false)

  return (
    <Card
      sx={{
        borderRadius: 5,
        overflow: 'hidden',
      }}
    >
      <CardActionArea onClick={() => onClick(photo.id)}>
        <Box sx={{ position: 'relative' }}>
          {!loaded ? (
            <Skeleton
              animation="wave"
              sx={{ aspectRatio: '4 / 5', transform: 'none' }}
              variant="rectangular"
            />
          ) : null}

          <Box
            component="img"
            alt={photo.name}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            src={photo.thumbnail}
            sx={{
              display: loaded ? 'block' : 'none',
              width: '100%',
              aspectRatio: '4 / 5',
              objectFit: 'cover',
            }}
          />

          <Stack
            direction="row"
            spacing={1}
            sx={{
              position: 'absolute',
              top: 14,
              left: 14,
              right: 14,
              justifyContent: 'space-between',
            }}
          >
            <Chip icon={<ImageRoundedIcon />} label={getSourceLabel(photo.source)} size="small" />
            <Chip
              color="default"
              icon={<CalendarMonthRoundedIcon />}
              label={formatPhotoDate(photo.createdAt)}
              size="small"
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            />
          </Stack>
        </Box>

        <Box sx={{ p: 1.75 }}>
          <Typography noWrap sx={{ fontWeight: 700 }}>
            {photo.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {photo.mimeType ?? 'image/*'}
          </Typography>
        </Box>
      </CardActionArea>
    </Card>
  )
}
