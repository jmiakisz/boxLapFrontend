import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import client from '../api/client'
import { useAuthStore } from '../store/authStore'
import AccountPage from './AccountPage'
import AdminPage from './AdminPage'
import { PrivacyPage } from './InfoPages'

vi.mock('../api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
const api = vi.mocked(client)

const me = { nickname: 'Jan', email: 'jan@example.com', createdAt: null, emailVerified: true, inviteMails: true, admin: false }
const company = { name: null, address: null, nip: null, email: null, phone: null }

function serve(routes: Record<string, unknown>) {
  api.get.mockImplementation((url: string) =>
    url in routes ? Promise.resolve({ data: routes[url] }) : Promise.reject(new Error(url)))
}

const show = (page: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>
  )

beforeEach(() => {
  vi.resetAllMocks()
  useAuthStore.setState({ token: 't', nickname: 'Jan', email: 'jan@example.com' })
})

it('polityka prywatności pokazuje dane firmy z panelu', async () => {
  serve({ '/auth/me': me, '/company': { ...company, name: 'Firma Testowa', email: 'kontakt@example.com' } })
  show(<PrivacyPage />)
  expect(await screen.findByText('Firma Testowa')).toBeTruthy()
})

it('panel admina jest zamknięty dla zwykłego konta', async () => {
  serve({ '/auth/me': me })
  show(<AdminPage />)
  expect(await screen.findByText('Tylko dla administratora.')).toBeTruthy()
})

it('administrator zapisuje dane firmy', async () => {
  serve({ '/auth/me': { ...me, admin: true }, '/company': company })
  api.put.mockImplementation((_url, data) => Promise.resolve({ data }))
  show(<AdminPage />)
  await userEvent.type(await screen.findByLabelText(/Nazwa firmy/), 'Firma Testowa')
  await userEvent.type(screen.getByLabelText(/Email kontaktowy/), 'kontakt@example.com')
  await userEvent.click(screen.getByText('Zapisz'))
  expect(await screen.findByText('✓ Zapisane')).toBeTruthy()
  expect(api.put).toHaveBeenCalledWith('/company', expect.objectContaining({ name: 'Firma Testowa' }))
})

it('usunięcie czasu wymaga potwierdzenia', async () => {
  serve({
    '/auth/me': me,
    '/tracks': [{ id: 't1', name: 'Tor Testowy' }],
    '/lap-records/mine': [{ id: 'l1', trackId: 't1', vehicle: null, lapDurationMs: 60_000, recordedAt: null }],
  })
  api.delete.mockResolvedValue({})
  show(<AccountPage />)
  expect(await screen.findByText('Tor Testowy')).toBeTruthy()
  await userEvent.click(screen.getByText('Usuń'))
  expect(api.delete).not.toHaveBeenCalled()
  await userEvent.click(screen.getByText('Tak'))
  expect(api.delete).toHaveBeenCalledWith('/lap-records/l1')
})
