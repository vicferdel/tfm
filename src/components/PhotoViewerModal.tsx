import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded'
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded'
import ZoomOutRoundedIcon from '@mui/icons-material/ZoomOutRounded'
import { AppBar, Box, Dialog, IconButton, Stack, Toolbar, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useCallback, useEffect, useMemo } from 'react'
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'

import type { PhotoItem } from '@/types/photo'
import { formatPhotoDate, getSourceLabel } from '@/utils/formatters'

interface PhotoViewerModalProps {
  open: boolean
  activePhotoId?: string
  photos: PhotoItem[]
  onClose: () => void
  onSelectPhoto: (photoId: string) => void
}

export function PhotoViewerModal({
  open,
  activePhotoId,
  photos,
  onClose,
  onSelectPhoto,
}: PhotoViewerModalProps) {
  const currentIndex = useMemo(
    () => photos.findIndex((photo) => photo.id === activePhotoId),
    [activePhotoId, photos],
  )
  const photo = currentIndex >= 0 ? photos[currentIndex] : undefined

  const showPrevious = useCallback(() => {
    if (currentIndex <= 0) {
      return
    }

    const previousPhoto = photos[currentIndex - 1]

    if (previousPhoto) {
      onSelectPhoto(previousPhoto.id)
    }
  }, [currentIndex, onSelectPhoto, photos])

  const showNext = useCallback(() => {
    if (currentIndex >= photos.length - 1) {
      return
    }

    const nextPhoto = photos[currentIndex + 1]

    if (nextPhoto) {
      onSelectPhoto(nextPhoto.id)
    }
  }, [currentIndex, onSelectPhoto, photos])

  useEffect(() => {
    if (!open || !photo) {
      return undefined
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }

      if (event.key === 'ArrowLeft') {
        showPrevious()
      }

      if (event.key === 'ArrowRight') {
        showNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose, open, photo, showNext, showPrevious])

  if (!photo) {
    return null
  }

  return (
    <Dialog
      fullScreen
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            bgcolor: '#05080d',
            backgroundImage:
              'radial-gradient(circle at top, rgba(95,209,191,0.12), transparent 30%)',
          },
        },
      }}
    >
      <AppBar
        position="absolute"
        sx={{
          bgcolor: 'transparent',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${alpha('#ffffff', 0.08)}`,
        }}
      >
        <Toolbar sx={{ gap: 2 }}>
          <IconButton edge="start" onClick={onClose} sx={{ color: '#ffffff' }}>
            <CloseRoundedIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }}>
            <Typography sx={{ color: '#ffffff', fontWeight: 700 }}>{photo.name}</Typography>
            <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.76) }}>
              {getSourceLabel(photo.source)} · {formatPhotoDate(photo.createdAt)}
            </Typography>
            {photo.album ? (
              <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.62) }}>
                {photo.album}
              </Typography>
            ) : null}
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          height: '100dvh',
          width: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          pt: 8,
        }}
      >
        <TransformWrapper key={photo.id} minScale={0.8} maxScale={5}>
          {({ resetTransform, zoomIn, zoomOut }) => (
            <>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  position: 'absolute',
                  right: 20,
                  top: 86,
                  zIndex: 2,
                }}
              >
                <IconButton onClick={() => zoomOut()} sx={{ color: '#ffffff' }}>
                  <ZoomOutRoundedIcon />
                </IconButton>
                <IconButton onClick={() => zoomIn()} sx={{ color: '#ffffff' }}>
                  <ZoomInRoundedIcon />
                </IconButton>
                <IconButton onClick={() => resetTransform()} sx={{ color: '#ffffff' }}>
                  <RestartAltRoundedIcon />
                </IconButton>
              </Stack>

              <IconButton
                disabled={currentIndex <= 0}
                onClick={showPrevious}
                sx={{
                  position: 'absolute',
                  left: { xs: 8, md: 24 },
                  zIndex: 2,
                  color: '#ffffff',
                  bgcolor: alpha('#ffffff', 0.06),
                }}
              >
                <ChevronLeftRoundedIcon />
              </IconButton>

              <TransformComponent
                contentStyle={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                wrapperStyle={{
                  width: '100%',
                  height: '100%',
                }}
              >
                <Box
                  component="img"
                  alt={photo.name}
                  src={photo.src}
                  sx={{
                    maxWidth: '100%',
                    maxHeight: '88vh',
                    objectFit: 'contain',
                    px: { xs: 2, md: 8 },
                    py: 2,
                  }}
                />
              </TransformComponent>

              <IconButton
                disabled={currentIndex >= photos.length - 1}
                onClick={showNext}
                sx={{
                  position: 'absolute',
                  right: { xs: 8, md: 24 },
                  zIndex: 2,
                  color: '#ffffff',
                  bgcolor: alpha('#ffffff', 0.06),
                }}
              >
                <ChevronRightRoundedIcon />
              </IconButton>
            </>
          )}
        </TransformWrapper>
      </Box>
    </Dialog>
  )
}
