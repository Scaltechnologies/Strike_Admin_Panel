import { RouterProvider } from '@tanstack/react-router'
import { AppProvider } from '@/providers/AppProvider'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { router } from '@/routes'

// ErrorBoundary catches rendering errors in the app tree.
// AppProvider makes shared context available to routed views.
// RouterProvider renders the configured routes.
export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>
    </ErrorBoundary>
  )
}
