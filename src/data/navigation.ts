import type { SvgIconComponent } from '@mui/icons-material'
import AlbumRoundedIcon from '@mui/icons-material/AlbumRounded'
import CollectionsRoundedIcon from '@mui/icons-material/CollectionsRounded'
import HomeRoundedIcon from '@mui/icons-material/HomeRounded'
import InfoRoundedIcon from '@mui/icons-material/InfoRounded'
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'

export interface NavigationItem {
  label: string
  path: string
  icon: SvgIconComponent
  description: string
}

export const navigationItems: NavigationItem[] = [
  {
    label: 'Inicio',
    path: '/',
    icon: HomeRoundedIcon,
    description: 'Resumen general',
  },
  {
    label: 'Mis Fotos',
    path: '/photos',
    icon: PhotoLibraryRoundedIcon,
    description: 'Carga, filtra y explora',
  },
  {
    label: 'Google Fotos',
    path: '/photos',
    icon: CollectionsRoundedIcon,
    description: 'Conecta tu cuenta',
  },
  {
    label: 'Álbumes',
    path: '/albums',
    icon: AlbumRoundedIcon,
    description: 'Agrupaciones inteligentes',
  },
  {
    label: 'Configuración',
    path: '/settings',
    icon: SettingsRoundedIcon,
    description: 'Tema y preferencias',
  },
  {
    label: 'Acerca de',
    path: '/about',
    icon: InfoRoundedIcon,
    description: 'Arquitectura y shell móvil',
  },
]

export const routeTitles: Record<string, string> = {
  '/': 'Galería Premium',
  '/photos': 'TFM',
  '/albums': 'Álbumes Dinámicos',
  '/settings': 'Ajustes',
  '/about': 'Acerca del Proyecto',
}
