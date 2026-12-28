import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import LoginPage from './pages/LoginPage'
import { ForgotPasswordPage, ResetPasswordPage } from './pages/PasswordResetPage'
import TracksPage from './pages/TracksPage'
import TrackPage from './pages/TrackPage'
import EventsPage from './pages/EventsPage'
import EventDetailPage from './pages/EventDetailPage'
import EventCreatePage from './pages/EventCreatePage'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuthStore } from './store/authStore'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
})

// Zmiana konta: dane poprzedniego użytkownika nie mogą zostać w pamięci podręcznej
useAuthStore.subscribe((state, prev) => {
  if (state.nickname !== prev.nickname) queryClient.clear()
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot" element={<ForgotPasswordPage />} />
          <Route path="/reset" element={<ResetPasswordPage />} />
          <Route path="/tracks" element={<TracksPage />} />
          <Route path="/tracks/:id" element={<TrackPage />} />

          {/* Protected */}
          <Route element={<ProtectedRoute />}>
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/create" element={<EventCreatePage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/tracks" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
