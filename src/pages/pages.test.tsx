import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import client from '../api/client'
import { useAuthStore } from '../store/authStore'
import { useCart } from '../store/cartStore'
import { usePrefs } from '../store/prefsStore'
import { formatPrice, parsePrice } from '../utils/money'
import AccountPage from './AccountPage'
import AdminPage from './AdminPage'
import CartPage from './CartPage'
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
  usePrefs.setState({ lang: 'pl', currency: 'pln' })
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
  await userEvent.click(await screen.findByText('Dane firmy'))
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

const shop = {
  locked: false, open: true, testMode: false, dispatchDays: 3,
  shippingPrices: { pln: { locker: 1200, courier: 1500 }, eur: { eu: 1500 } },
  products: [{ id: 'p1', slug: 'a', name: 'Produkt A', price: 49_900, priceEur: 11_900, stock: 3, features: [], featuresEn: [], images: [] }],
}

it('koszyk wysyła sumę z dostawą i komunikat serwera pokazuje klientowi', async () => {
  useAuthStore.setState({ token: null, nickname: null, email: null })
  useCart.setState({ items: { p1: 2, wycofany: 1 } })
  serve({ '/shop': shop })
  api.post.mockRejectedValue(Object.assign(new Error(), {
    isAxiosError: true, response: { data: { message: 'Nie mamy tylu sztuk' } },
  }))
  show(<CartPage />)
  await userEvent.type(await screen.findByLabelText('Kod Paczkomatu'), 'WAW01A')
  await userEvent.type(screen.getByLabelText('Imię i nazwisko'), 'Jan Testowy')
  await userEvent.type(screen.getByLabelText('Email'), 'jan@example.com')
  await userEvent.type(screen.getByLabelText('Telefon'), '500600700')
  await userEvent.click(screen.getByLabelText(/Akceptuję/))
  await userEvent.click(screen.getByText('Zamawiam z obowiązkiem zapłaty'))
  expect(await screen.findByText('Nie mamy tylu sztuk')).toBeTruthy()
  expect(api.post).toHaveBeenCalledWith('/shop/orders', expect.objectContaining({
    items: [{ productId: 'p1', quantity: 2 }], expectedTotal: 101_000, shipping: 'locker', acceptTerms: true,
  }))
})

it('w trybie testowym klient nie może zamówić', async () => {
  useAuthStore.setState({ token: null, nickname: null, email: null })
  useCart.setState({ items: { p1: 1 } })
  serve({ '/shop': { ...shop, testMode: true } })
  show(<CartPage />)
  expect(await screen.findByText(/w trakcie uruchamiania/)).toBeTruthy()
  expect(screen.queryByText('Zamawiam z obowiązkiem zapłaty')).toBeNull()
})

it('po angielsku i w euro pokazuje cenę w EUR i dostawę do UE', async () => {
  usePrefs.setState({ lang: 'en', currency: 'eur' })
  useCart.setState({ items: { p1: 1 } })
  serve({ '/shop': shop })
  show(<CartPage />)
  expect(await screen.findByText('Order with obligation to pay')).toBeTruthy()
  expect(screen.getByText('€134.00')).toBeTruthy()
  expect(screen.getByText('Germany')).toBeTruthy()
})

it('niezalogowany widzi prośbę o logowanie, gdy sklep jest zablokowany', async () => {
  useAuthStore.setState({ token: null, nickname: null, email: null })
  serve({ '/shop': { ...shop, locked: true, products: [], shippingPrices: {} } })
  show(<CartPage />)
  expect(await screen.findByText(/dostępny po zalogowaniu/)).toBeTruthy()
})

it('kwoty', () => {
  expect(parsePrice('1 499,9')).toBe(149_990)
  expect(parsePrice('19.99')).toBe(1999)
  expect(parsePrice('abc')).toBeNull()
  expect(formatPrice(49_990)).toMatch(/499,90/)
})
