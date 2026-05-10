import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import { Box, Card, CardActionArea, Chip, Skeleton, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'

import type { PhotoItem } from '@/types/photo'
import { formatPhotoDate, getSourceLabel } from '@/utils/formatters'

interface PhotoCardProps {
  photo: PhotoItem
  onClick: (photoId: string) => void
}

export function PhotoCard({ photo, onClick }: PhotoCardProps) {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setLoaded(false)
  }, [photo.thumbnail])

  return (
    <Card
      sx={{
        borderRadius: 5,
        overflow: 'hidden',
      }}
    >
      <CardActionArea onClick={() => onClick(photo.id)}>
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            aspectRatio: '4 / 5',
            bgcolor: (theme) =>
              theme.palette.mode === 'light' ? 'rgba(22, 50, 63, 0.06)' : 'rgba(255,255,255,0.04)',
          }}
        >
          {!loaded ? (
            <Skeleton
              animation="wave"
              sx={{
                position: 'absolute',
                inset: 0,
                transform: 'none',
              }}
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
              display: 'block',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: loaded ? 1 : 0,
              transition: 'opacity 180ms ease',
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
            {photo.album ?? photo.mimeType ?? 'image/*'}
          </Typography>
        </Box>
      </CardActionArea>
    </Card>
  )
}
