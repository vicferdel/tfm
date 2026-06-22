import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import TravelExploreRoundedIcon from '@mui/icons-material/TravelExploreRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  Checkbox,
  Chip,
  LinearProgress,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'

import type { PhotoItem } from '@/types/photo'
import { formatPhotoDate, getSourceLabel } from '@/utils/formatters'

interface PhotoCardProps {
  photo: PhotoItem
  isSelected?: boolean
  selectionMode?: boolean
  onClick: (photoId: string) => void
  onDelete: (photoId: string) => void
  onFindSimilar: (photoId: string) => void
  onToggleSelect: (photoId: string) => void
}

export function PhotoCard({
  photo,
  isSelected = false,
  selectionMode = false,
  onClick,
  onDelete,
  onFindSimilar,
  onToggleSelect,
}: PhotoCardProps) {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setLoaded(false)
  }, [photo.thumbnail])

  return (
    <Card
      sx={{
        borderRadius: 5,
        overflow: 'hidden',
        outline: isSelected ? '2px solid' : 'none',
        outlineColor: 'primary.main',
      }}
    >
      <CardActionArea
        onClick={() => {
          if (selectionMode) {
            onToggleSelect(photo.id)
            return
          }
          onClick(photo.id)
        }}
      >
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            aspectRatio: '4 / 5',
            bgcolor: (theme) =>
              theme.palette.mode === 'light'
                ? 'rgba(22, 50, 63, 0.06)'
                : 'rgba(255,255,255,0.04)',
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
              alignItems: 'flex-start',
            }}
          >
            <Chip icon={<ImageRoundedIcon />} label={getSourceLabel(photo.source)} size="small" />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Checkbox
                checked={isSelected}
                color="primary"
                icon={<CheckCircleRoundedIcon sx={{ color: 'rgba(255,255,255,0.72)' }} />}
                checkedIcon={<CheckCircleRoundedIcon />}
                slotProps={{
                  input: { 'aria-label': `Seleccionar ${photo.name}` },
                }}
                onClick={(event) => {
                  event.stopPropagation()
                }}
                onChange={() => {
                  onToggleSelect(photo.id)
                }}
                sx={{
                  p: 0.25,
                  bgcolor: 'rgba(255,255,255,0.82)',
                  borderRadius: 999,
                }}
              />
              <Chip
                color="default"
                icon={<CalendarMonthRoundedIcon />}
                label={formatPhotoDate(photo.createdAt)}
                size="small"
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              />
            </Stack>
          </Stack>

          {photo.processingStatus && photo.processingStatus !== 'ready' ? (
            <LinearProgress
              color={photo.processingStatus === 'failed' ? 'error' : 'primary'}
              sx={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
            />
          ) : null}
        </Box>

        <Box sx={{ p: 1.75 }}>
          <Typography noWrap sx={{ fontWeight: 700 }}>
            {photo.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {photo.album ?? photo.mimeType ?? 'image/*'}
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1, flexWrap: 'wrap' }}>
            {typeof photo.qualityScore === 'number' ? (
              <Chip
                color="primary"
                icon={<TaskAltRoundedIcon />}
                label={`Calidad ${Math.round(photo.qualityScore * 100)}%`}
                size="small"
                variant="outlined"
              />
            ) : null}
            {photo.protectedFromDeletion ? (
              <Chip color="success" label="Protegida" size="small" />
            ) : null}
            {photo.processingStatus === 'failed' ? (
              <Chip
                color="error"
                icon={<WarningAmberRoundedIcon />}
                label="Análisis fallido"
                size="small"
              />
            ) : null}
          </Stack>
        </Box>
      </CardActionArea>
      <CardActions sx={{ px: 1.5, pb: 1.5, pt: 0, justifyContent: 'space-between' }}>
        <Button
          size="small"
          startIcon={<TravelExploreRoundedIcon />}
          onClick={(event) => {
            event.stopPropagation()
            onFindSimilar(photo.id)
          }}
        >
          Parecidas
        </Button>
        <Button
          color="error"
          size="small"
          startIcon={<DeleteOutlineRoundedIcon />}
          onClick={(event) => {
            event.stopPropagation()
            onDelete(photo.id)
          }}
        >
          
        </Button>
      </CardActions>
    </Card>
  )
}
