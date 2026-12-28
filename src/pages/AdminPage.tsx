import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getAdminLaps, getCompany, saveCompany, setTrackVerified } from '../api/admin'
import { deleteEventLap } from '../api/events'
import { deleteLap } from '../api/lapRecords'
import { deleteTrack, getTracks } from '../api/tracks'
import ConfirmButton from '../components/ConfirmButton'
import Page from '../components/Page'
import { cardClass, inputClass, primaryButton } from '../components/ui'
import { useMe } from '../hooks/useMe'
import { errorMessage } from '../utils/errors'
import { formatDate, formatLapTime } from '../utils/time'
import { Orders, Products, ShopConfig } from './AdminShop'
import type { AdminLap, CompanyInfo } from '../types'

type Tab = 'orders' | 'products' | 'shop' | 'company' | 'laps' | 'tracks'
const TABS: [Tab, string][] = [
  ['orders', 'Zamówienia'], ['products', 'Produkty'], ['shop', 'Sklep'], ['company', 'Dane firmy'], ['laps', 'Czasy'], ['tracks', 'Tory'],
]

export default function AdminPage() {
  const me = useMe()
  const [tab, setTab] = useState<Tab>('orders')

  if (!me) return <Page title="Panel admina"><p className="text-gray-400">Ładowanie…</p></Page>
  if (!me.admin) return <Page title="Panel admina"><p className="text-red-400">Tylko dla administratora.</p></Page>

  return (
    <Page title="Panel admina">
      <div className="flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} aria-pressed={tab === key}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              tab === key ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'orders' && <Orders />}
      {tab === 'products' && <Products />}
      {tab === 'shop' && <ShopConfig />}
      {tab === 'company' && <Company />}
      {tab === 'laps' && <Laps />}
      {tab === 'tracks' && <Tracks />}
    </Page>
  )
}

function Company() {
  const { data, isError } = useQuery({ queryKey: ['company'], queryFn: getCompany })
  if (isError) return <p className="text-red-400 text-sm">Nie udało się wczytać danych.</p>
  if (!data) return <p className="text-gray-400 text-sm">Ładowanie…</p>
  return <CompanyForm initial={data} />
}

const FIELDS: { key: keyof CompanyInfo; label: string; type?: string; required?: boolean; hint?: string }[] = [
  { key: 'name', label: 'Nazwa firmy lub imię i nazwisko', required: true },
  { key: 'address', label: 'Adres' },
  { key: 'nip', label: 'NIP' },
  { key: 'email', label: 'Email kontaktowy', type: 'email', required: true },
  { key: 'phone', label: 'Telefon', type: 'tel' },
]

function CompanyForm({ initial }: { initial: CompanyInfo }) {
  const qc = useQueryClient()
  const [info, setInfo] = useState(initial)
  const save = useMutation({
    mutationFn: saveCompany,
    onSuccess: (saved) => {
      qc.setQueryData(['company'], saved)
      setInfo(saved)
    },
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(info)
  }
  return (
    <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      <p className="text-sm text-gray-300">
        Te dane są publiczne. Pokazują się w <Link to="/privacy" className="underline">polityce prywatności</Link> i
        w <Link to="/contact" className="underline">kontakcie</Link>. Sklep wymaga też adresu.
      </p>
      {FIELDS.map(({ key, label, type = 'text', required }) => (
        <label key={key} className="block text-sm text-gray-300 space-y-1.5">
          <span>{label}{!required && <span className="text-gray-400"> (opcjonalnie)</span>}</span>
          <input type={type} required={required} value={info[key] ?? ''} className={inputClass}
            onChange={(e) => { save.reset(); setInfo((prev) => ({ ...prev, [key]: e.target.value })) }} />
        </label>
      ))}
      {save.isError && <p className="text-sm text-red-400">{errorMessage(save.error, 'Nie udało się zapisać.')}</p>}
      {save.isSuccess && <p className="text-sm text-green-400">✓ Zapisane</p>}
      <button type="submit" disabled={save.isPending} className={primaryButton}>Zapisz</button>
    </form>
  )
}

function Laps() {
  const qc = useQueryClient()
  const [flagged, setFlagged] = useState(true)
  const { data: laps = [], isLoading, isError } = useQuery({
    queryKey: ['admin-laps', flagged], queryFn: () => getAdminLaps(flagged),
  })
  const { data: tracks = [] } = useQuery({ queryKey: ['tracks'], queryFn: getTracks })
  const remove = useMutation({
    mutationFn: (lap: AdminLap) => (lap.eventId ? deleteEventLap(lap.eventId, lap.id) : deleteLap(lap.id)),
    onSuccess: () => {
      for (const key of ['admin-laps', 'lap-records', 'event-leaderboard', 'my-laps'])
        qc.invalidateQueries({ queryKey: [key] })
    },
  })

  return (
    <section className="space-y-4">
      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" checked={flagged} onChange={(e) => setFlagged(e.target.checked)}
          className="w-4 h-4 accent-red-600" />
        Tylko podejrzane
      </label>
      <p className="text-sm text-gray-400">
        Podejrzany czas nie zgadza się ze śladem GPS. To podpowiedź, nie dowód: słaby sygnał daje podobny efekt.
      </p>
      {isLoading && <p className="text-gray-400 text-sm">Ładowanie…</p>}
      {isError && <p className="text-red-400 text-sm">Błąd ładowania czasów.</p>}
      {remove.isError && <p className="text-red-400 text-sm">{errorMessage(remove.error, 'Nie udało się usunąć czasu.')}</p>}
      {!isLoading && !isError && laps.length === 0 && <p className="text-gray-400 text-sm">Nic do pokazania.</p>}
      {laps.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-400">
              <tr>
                <th className="text-left px-4 py-3">Kierowca</th>
                <th className="text-left px-4 py-3">Gdzie</th>
                <th className="text-right px-4 py-3">Data</th>
                <th className="text-right px-4 py-3">Czas</th>
                <th className="text-left px-4 py-3">Uwagi</th>
                <th className="px-4 py-3" aria-label="Akcje" />
              </tr>
            </thead>
            <tbody>
              {laps.map((lap) => (
                <tr key={lap.id} className="border-t border-gray-800">
                  <td className="px-4 py-3">{lap.driverNickname}</td>
                  <td className="px-4 py-3 text-gray-300">
                    {lap.eventId
                      ? <Link to={`/events/${lap.eventId}`} className="underline underline-offset-4">Event</Link>
                      : tracks.find((t) => t.id === lap.trackId)?.name ?? 'usunięty tor'}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-400">{formatDate(lap.recordedAt)}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {lap.eventId
                      ? formatLapTime(lap.lapDurationMs)
                      : <Link to={`/laps/${lap.id}`} className="underline underline-offset-4">{formatLapTime(lap.lapDurationMs)}</Link>}
                  </td>
                  <td className="px-4 py-3 text-yellow-400">{lap.flag && `⚠ ${lap.flag}`}</td>
                  <td className="px-4 py-3 text-right">
                    <ConfirmButton label="Usuń" question="Usunąć ten czas?" disabled={remove.isPending}
                      onConfirm={() => remove.mutate(lap)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

const SHOWN = 100

function Tracks() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const { data: tracks = [], isLoading, isError } = useQuery({ queryKey: ['tracks'], queryFn: getTracks })
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['tracks'] })
    qc.invalidateQueries({ queryKey: ['track'] })
  }
  const verify = useMutation({
    mutationFn: ({ id, verified }: { id: string; verified: boolean }) => setTrackVerified(id, verified),
    onSuccess: refresh,
  })
  const remove = useMutation({ mutationFn: deleteTrack, onSuccess: refresh })
  const error = verify.error ?? remove.error
  const found = tracks
    .filter((t) => t.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => Number(a.verified) - Number(b.verified) || a.name.localeCompare(b.name, 'pl'))

  return (
    <section className="space-y-4">
      <input type="search" aria-label="Szukaj toru" placeholder="Szukaj toru…" value={search}
        onChange={(e) => setSearch(e.target.value)} className={inputClass} />
      {isLoading && <p className="text-gray-400 text-sm">Ładowanie…</p>}
      {isError && <p className="text-red-400 text-sm">Błąd ładowania torów.</p>}
      {error && <p className="text-red-400 text-sm">{errorMessage(error, 'Nie udało się zapisać zmiany.')}</p>}
      <ul className="bg-gray-900 border border-gray-800 rounded-xl divide-y divide-gray-800 text-sm">
        {found.slice(0, SHOWN).map((t) => (
          <li key={t.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <Link to={`/tracks/${t.id}`} className="hover:text-red-400">
              {t.name} <span className="text-gray-400">{t.country}</span>
            </Link>
            <span className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={t.verified} disabled={verify.isPending} className="w-4 h-4 accent-red-600"
                  onChange={(e) => verify.mutate({ id: t.id, verified: e.target.checked })} />
                oficjalny
              </label>
              <ConfirmButton label="Usuń" question="Usunąć tor?" disabled={remove.isPending}
                onConfirm={() => remove.mutate(t.id)} />
            </span>
          </li>
        ))}
      </ul>
      {found.length > SHOWN && (
        <p className="text-sm text-gray-400">Pokazano {SHOWN} z {found.length}. Zawęź wyszukiwanie.</p>
      )}
    </section>
  )
}
