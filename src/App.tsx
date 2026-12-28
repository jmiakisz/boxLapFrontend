import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import LoginPage from './pages/LoginPage'
import AccountPage from './pages/AccountPage'
import AdminPage from './pages/AdminPage'
import LapPage from './pages/LapPage'
import CartPage from './pages/CartPage'
import HomePage from './pages/HomePage'
import OrderPage from './pages/OrderPage'
import ProductPage from './pages/ProductPage'
import { ContactPage, PrivacyPage, TermsPage } from './pages/InfoPages'
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from './pages/PasswordResetPage'
import TracksPage from './pages/TracksPage'
import TrackPage from './pages/TrackPage'
import EventsPage from './pages/EventsPage'
import EventDetailPage from './pages/EventDetailPage'
import EventCreatePage from './pages/EventCreatePage'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuthStore } from './store/authStore'
import { usePrefs } from './store/prefsStore'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
})

// Zmiana konta: dane poprzedniego użytkownika nie mogą zostać w pamięci podręcznej
useAuthStore.subscribe((state, prev) => {
  if (state.nickname !== prev.nickname) queryClient.clear()
})

export default function App() {
  const lang = usePrefs((s) => s.lang)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter key={lang}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/order/:number" element={<OrderPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot" element={<ForgotPasswordPage />} />
          <Route path="/reset" element={<ResetPasswordPage />} />
          <Route path="/verify" element={<VerifyEmailPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/laps/:id" element={<LapPage />} />
          <Route path="/tracks" element={<TracksPage />} />
          <Route path="/tracks/:id" element={<TrackPage />} />

          {/* Protected */}
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/create" element={<EventCreatePage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Footer />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
