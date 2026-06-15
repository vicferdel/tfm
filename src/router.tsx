import { createBrowserRouter, RouterProvider } from 'react-router'

import { AppLayout } from '@/layouts/AppLayout'
import { AboutPage } from '@/pages/AboutPage'
import { AlbumsPage } from '@/pages/AlbumsPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PhotosPage } from '@/pages/PhotosPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SimilarityGroupsPage } from '@/pages/SimilarityGroupsPage'
import { SuggestionsPage } from '@/pages/SuggestionsPage'

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'photos',
        element: <PhotosPage />,
      },
      {
        path: 'albums',
        element: <AlbumsPage />,
      },
      {
        path: 'similar-groups',
        element: <SimilarityGroupsPage />,
      },
      {
        path: 'suggestions',
        element: <SuggestionsPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: 'about',
        element: <AboutPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
