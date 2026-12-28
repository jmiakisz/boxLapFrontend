import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { createEvent } from '../api/events'
import { getTracks } from '../api/tracks'
import { checkNick } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import { errorMessage } from '../utils/errors'
import VehicleClassFields from '../components/VehicleClassFields'
import type { VehicleClass } from '../types'
import { tr } from '../i18n'

let classIdCounter = 0
const newClassId = () => `class-${++classIdCounter}`

const EMPTY_CLASS = (): VehicleClass => ({
  id: newClassId(),
  name: '',
  types: [],
  categories: [],
  minCc: null,
  maxCc: null,
  minHp: null,
  maxHp: null,
})

export default function EventCreatePage() {
  const navigate = useNavigate()
  const nick = useAuthStore((s) => s.nickname)!

  const { data: tracks = [] } = useQuery({ queryKey: ['tracks'], queryFn: getTracks })

  const [name, setName] = useState('')
  const [trackId, setTrackId] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [classes, setClasses] = useState<VehicleClass[]>([EMPTY_CLASS()])
  const [invitedNicks, setInvitedNicks] = useState<string[]>([])
  const [nickInput, setNickInput] = useState('')
  const [nickChecking, setNickChecking] = useState(false)
  const [nickError, setNickError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: createEvent,
    onSuccess: (event) => navigate(`/events/${event.id}`),
    onError: (err) => setError(errorMessage(err, tr('Błąd zapisu eventu.'))),
  })

  const updateClass = (id: string, patch: Partial<VehicleClass>) =>
    setClasses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const addNick = async () => {
    const n = nickInput.trim()
    if (!n) return
    setNickError(null)
    if (n === nick) { setNickError(tr('Nie możesz zaprosić siebie.')); return }
    if (invitedNicks.includes(n)) { setNickError(tr('Nick już na liście.')); return }
    setNickChecking(true)
    try {
      const { taken } = await checkNick(n)
      if (!taken) { setNickError(tr('Nick "{nick}" nie istnieje.', { nick: n })); return }
      setInvitedNicks((prev) => [...prev, n])
      setNickInput('')
    } catch {
      setNickError(tr('Błąd weryfikacji nicku.'))
    } finally {
      setNickChecking(false)
    }
  }

  const handleNickKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); void addNick() }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!trackId) { setError(tr('Wybierz tor.')); return }
    if (!startAt || !endAt) { setError(tr('Podaj daty.')); return }
    if (new Date(endAt) <= new Date(startAt)) { setError(tr('Koniec musi być po początku.')); return }
    if (classes.some((c) => !c.name.trim())) { setError(tr('Każda klasa musi mieć nazwę.')); return }

    mutation.mutate({
      name,
      trackId,
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      invitedNicks,
      // id jest tylko kluczem formularza — właściwe nadaje serwer
      vehicleClasses: classes.map((c) => ({
        name: c.name,
        types: c.types,
        categories: c.categories,
        minCc: c.minCc || null,
        maxCc: c.maxCc || null,
        minHp: c.minHp || null,
        maxHp: c.maxHp || null,
      })),
    })
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link to="/events" className="text-sm text-gray-400 hover:text-white transition-colors">
          {tr('← Eventy')}
        </Link>
        <h1 className="font-bold text-lg">{tr('Nowy event')}</h1>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic info */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{tr('Podstawowe')}</h2>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">{tr('Nazwa eventu')}</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3.5 py-2.5
                           focus:outline-none focus:ring-2 focus:ring-red-500 placeholder:text-gray-600"
                placeholder={tr('np. Trackday Poznań – sierpień')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">{tr('Tor')}</label>
              <select
                required
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3.5 py-2.5
                           focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">{tr('Wybierz tor…')}</option>
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}{t.country ? ` (${t.country})` : ''}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Start</label>
                <input
                  type="datetime-local"
                  required
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3.5 py-2.5
                             focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">{tr('Koniec')}</label>
                <input
                  type="datetime-local"
                  required
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3.5 py-2.5
                             focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
          </section>

          {/* Vehicle classes */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{tr('Klasy pojazdów')}</h2>
              <button
                type="button"
                onClick={() => setClasses((prev) => [...prev, EMPTY_CLASS()])}
                className="text-sm text-red-400 hover:text-red-300 cursor-pointer"
              >
                {tr('+ Dodaj klasę')}
              </button>
            </div>

            <div className="space-y-4">
              {classes.map((vc, idx) => (
                <div key={vc.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">{tr('Klasa')}{' '}{idx + 1}</span>
                    {classes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setClasses((prev) => prev.filter((c) => c.id !== vc.id))}
                        className="text-xs text-gray-600 hover:text-red-400 cursor-pointer"
                      >
                        {tr('Usuń')}
                      </button>
                    )}
                  </div>

                  <VehicleClassFields value={vc} onChange={(patch) => updateClass(vc.id, patch)} />
                </div>
              ))}
            </div>
          </section>

          {/* Invitations */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{tr('Zaproszenia')}</h2>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder={tr('Nick kierowcy…')}
                value={nickInput}
                onChange={(e) => setNickInput(e.target.value)}
                onKeyDown={handleNickKeyDown}
                className="flex-1 bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3.5 py-2.5
                           focus:outline-none focus:ring-2 focus:ring-red-500 placeholder:text-gray-600"
              />
              <button
                type="button"
                onClick={() => void addNick()}
                disabled={nickChecking}
                className="bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                {nickChecking ? '…' : tr('Dodaj')}
              </button>
            </div>

            {nickError && (
              <p className="text-xs text-red-400">{nickError}</p>
            )}

            {invitedNicks.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {invitedNicks.map((n) => (
                  <span
                    key={n}
                    className="flex items-center gap-1.5 bg-gray-800 text-gray-200 text-sm px-3 py-1.5 rounded-lg"
                  >
                    {n}
                    <button
                      type="button"
                      onClick={() => setInvitedNicks((prev) => prev.filter((x) => x !== n))}
                      className="text-gray-500 hover:text-red-400 cursor-pointer leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {invitedNicks.length === 0 && (
              <p className="text-xs text-gray-600">{tr('Możesz też zapraszać po utworzeniu eventu.')}</p>
            )}
          </section>

          {error && (
            <div className="text-sm text-red-400 bg-red-950 rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-900 text-white font-semibold
                       py-3 rounded-xl transition-colors cursor-pointer"
          >
            {mutation.isPending ? tr('Zapisywanie…') : tr('Utwórz event')}
          </button>
        </form>
      </main>
    </div>
  )
}
