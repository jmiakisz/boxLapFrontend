import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { useState } from 'react'
import {
  acceptEvent, addEventClass, declineEvent, deleteEventLap, getEvent, getLeaderboard, inviteToEvent, removeParticipant,
} from '../api/events'
import { checkNick } from '../api/auth'
import { getTrack } from '../api/tracks'
import { useAuthStore } from '../store/authStore'
import { errorMessage } from '../utils/errors'
import { formatLapTime } from '../utils/time'
import ConfirmButton from '../components/ConfirmButton'
import EventSettings from '../components/EventSettings'
import { useMe } from '../hooks/useMe'
import VehicleClassFields from '../components/VehicleClassFields'
import type { Event, VehicleClass } from '../types'
import { locale, tr } from '../i18n'

const EMPTY_CLASS = (): VehicleClass => ({
  id: '', // nadaje serwer
  name: '',
  types: [],
  categories: [],
  minCc: null,
  maxCc: null,
  minHp: null,
  maxHp: null,
})

const isLive = (e: Event | undefined) => {
  const now = new Date()
  return !!e && new Date(e.startAt) <= now && now < new Date(e.endAt)
}

const range = (min: number | null, max: number | null, unit: string) =>
  min && max ? `${min}–${max}${unit}` : min ? `od ${min}${unit}` : max ? `do ${max}${unit}` : null

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const nick = useAuthStore((s) => s.nickname)!
  const qc = useQueryClient()

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event', id],
    queryFn: () => getEvent(id!),
    enabled: !!id,
    refetchInterval: 60_000,
  })

  const { data: track } = useQuery({
    queryKey: ['track', event?.trackId],
    queryFn: () => getTrack(event!.trackId),
    enabled: !!event,
  })

  const respond = useMutation({
    mutationFn: (going: boolean) => (going ? acceptEvent(id!) : declineEvent(id!)),
    onSuccess: (updated) => {
      qc.setQueryData(['event', id], updated)
      qc.invalidateQueries({ queryKey: ['events'] })
    },
  })

  const me = useMe()
  const [editing, setEditing] = useState(false)
  const removeNick = useMutation({
    mutationFn: (n: string) => removeParticipant(id!, n),
    onSuccess: (updated) => {
      qc.setQueryData(['event', id], updated)
      qc.invalidateQueries({ queryKey: ['event-leaderboard', id] })
    },
  })
  const removeLap = useMutation({
    mutationFn: (lapId: string) => deleteEventLap(id!, lapId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event-leaderboard', id] }),
  })
  const manageError = removeNick.error ?? removeLap.error

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [inviteNick, setInviteNick] = useState('')
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteChecking, setInviteChecking] = useState(false)
  const [addingClass, setAddingClass] = useState(false)
  const [newClass, setNewClass] = useState<VehicleClass>(EMPTY_CLASS())
  const [addClassError, setAddClassError] = useState<string | null>(null)

  const inviteMutation = useMutation({
    mutationFn: (n: string) => inviteToEvent(id!, n),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['event', id] })
      setInviteNick('')
      setInviteError(null)
    },
    onError: (err) => setInviteError(errorMessage(err, tr('Nie udało się zaprosić kierowcy.'))),
  })

  const addClassMutation = useMutation({
    mutationFn: (vc: VehicleClass) => addEventClass(id!, vc),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['event', id] })
      const added = updated.vehicleClasses[updated.vehicleClasses.length - 1]
      if (added) setSelectedClassId(added.id)
      setAddingClass(false)
      setNewClass(EMPTY_CLASS())
      setAddClassError(null)
    },
    onError: (err) => setAddClassError(errorMessage(err, tr('Nie udało się dodać klasy.'))),
  })

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newClass.name.trim()) { setAddClassError(tr('Podaj nazwę klasy.')); return }
    addClassMutation.mutate(newClass)
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = inviteNick.trim()
    if (!n) return
    setInviteError(null)
    if (n === nick) { setInviteError(tr('Nie możesz zaprosić siebie.')); return }
    setInviteChecking(true)
    try {
      const { taken } = await checkNick(n)
      if (!taken) { setInviteError(tr('Nick "{nick}" nie istnieje.', { nick: n })); return }
      inviteMutation.mutate(n)
    } catch {
      setInviteError(tr('Błąd weryfikacji nicku.'))
    } finally {
      setInviteChecking(false)
    }
  }

  const activeClassId = selectedClassId ?? event?.vehicleClasses[0]?.id ?? null

  const { data: leaderboard = [] } = useQuery({
    queryKey: ['event-leaderboard', id, activeClassId],
    queryFn: () => getLeaderboard(id!, activeClassId!),
    enabled: !!id && !!activeClassId,
    refetchInterval: isLive(event) ? 10_000 : false, // wyniki na żywo w trakcie eventu
  })

  if (isLoading) return <LoadingScreen />
  if (!event) {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6 space-y-3">
        <p className="text-red-400">{errorMessage(error, tr('Nie znaleziono eventu.'))}</p>
        <Link to="/events" className="text-sm text-gray-400 hover:text-white">{tr('← Eventy')}</Link>
      </div>
    )
  }

  const now = new Date()
  const isActive = isLive(event)
  const isPast = now >= new Date(event.endAt)
  const isOrganizer = event.organizerNick === nick || !!me?.admin // administrator może to samo
  const isMember = event.organizerNick === nick ||
    [event.invitedNicks, event.acceptedNicks, event.declinedNicks].some((list) => list.includes(nick))
  const isAccepted = event.acceptedNicks.includes(nick)
  const isDeclined = event.declinedNicks.includes(nick)

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link to="/events" className="text-sm text-gray-400 hover:text-white transition-colors">
          {tr('← Eventy')}
        </Link>
        <div className="flex items-center gap-2">
          <h1 className="font-bold text-lg">{event.name}</h1>
          {isActive && (
            <span className="text-xs bg-red-900 text-red-400 px-2 py-0.5 rounded-full animate-pulse">
              LIVE
            </span>
          )}
          {isPast && (
            <span className="text-xs bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full">
              {tr('zakończony')}
            </span>
          )}
        </div>
        {isOrganizer && !editing && (
          <button type="button" onClick={() => setEditing(true)}
            className="ml-auto text-sm text-gray-300 hover:text-white cursor-pointer">
            {tr('Edytuj')}
          </button>
        )}
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {isOrganizer && editing && <EventSettings event={event} onClose={() => setEditing(false)} />}
        {manageError && (
          <p className="mb-4 text-sm text-red-400">{errorMessage(manageError, tr('Nie udało się zapisać zmiany.'))}</p>
        )}

        {/* Event meta */}
        <div className="mb-8 flex flex-wrap gap-6 text-sm text-gray-400">
          <div>
            <span className="text-gray-600 text-xs uppercase tracking-wider block mb-0.5">{tr('Tor')}</span>
            <Link to={`/tracks/${event.trackId}`} className="hover:text-white transition-colors">
              {track?.name ?? '—'}
            </Link>
          </div>
          <div>
            <span className="text-gray-600 text-xs uppercase tracking-wider block mb-0.5">{tr('Organizator')}</span>
            {event.organizerNick}
          </div>
          <div>
            <span className="text-gray-600 text-xs uppercase tracking-wider block mb-0.5">{tr('Data')}</span>
            {new Date(event.startAt).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div>
            <span className="text-gray-600 text-xs uppercase tracking-wider block mb-0.5">{tr('Godziny')}</span>
            {new Date(event.startAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}
            {' – '}
            {new Date(event.endAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div>
            <span className="text-gray-600 text-xs uppercase tracking-wider block mb-0.5">{tr('Uczestnicy')}</span>
            {event.acceptedNicks.length}{' '}{tr('zaakceptowanych')}
          </div>
        </div>

        {!isPast && isMember && (
          <div className="mb-8 flex flex-wrap items-center gap-3">
            <span className="text-sm text-gray-400">
              {isAccepted ? tr('Bierzesz udział.') : isDeclined ? tr('Nie bierzesz udziału.') : tr('Jedziesz?')}
            </span>
            <button
              type="button"
              onClick={() => respond.mutate(true)}
              disabled={respond.isPending || isAccepted}
              className="text-sm px-4 py-2 rounded-lg bg-green-900 text-green-400 hover:bg-green-800
                         disabled:opacity-50 transition-colors cursor-pointer"
            >
              {tr('Jadę')}
            </button>
            <button
              type="button"
              onClick={() => respond.mutate(false)}
              disabled={respond.isPending || isDeclined}
              className="text-sm px-4 py-2 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700
                         disabled:opacity-50 transition-colors cursor-pointer"
            >
              {tr('Nie jadę')}
            </button>
            {respond.isError && (
              <p className="text-xs text-red-400">{errorMessage(respond.error, tr('Nie udało się zapisać odpowiedzi.'))}</p>
            )}
          </div>
        )}

        {/* Participants + invite (organizer only) */}
        <div className="mb-8 bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div className="space-y-3 min-w-0">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{tr('Uczestnicy')}</h2>
              {[
                { label: tr('Zaakceptowali'), nicks: event.acceptedNicks, color: 'text-green-400' },
                { label: tr('Zaproszeni'), nicks: event.invitedNicks, color: 'text-yellow-400' },
                { label: tr('Odrzucili'), nicks: event.declinedNicks, color: 'text-gray-500' },
              ].map(({ label, nicks, color }) =>
                nicks.length > 0 ? (
                  <div key={label}>
                    <span className="text-xs text-gray-600 block mb-1">{label}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {nicks.map((n) => (
                        <span key={n} className={`text-sm ${color} bg-gray-800 px-2.5 py-1 rounded-lg`}>
                          {n}
                          {isOrganizer && (
                            <span className="ml-2">
                              <ConfirmButton label={tr('usuń')} question={tr('Usunąć osobę i jej czasy?')}
                                disabled={removeNick.isPending} onConfirm={() => removeNick.mutate(n)} />
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null
              )}
              {event.acceptedNicks.length === 0 && event.invitedNicks.length === 0 && (
                <p className="text-sm text-gray-600">{tr('Brak uczestników.')}</p>
              )}
            </div>

            {isOrganizer && (
              <form onSubmit={handleInvite} className="shrink-0">
                <label className="text-xs text-gray-600 uppercase tracking-wider block mb-2">
                  {tr('Zaproś kierowcę')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={tr('Nick…')}
                    value={inviteNick}
                    onChange={(e) => setInviteNick(e.target.value)}
                    className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2
                               focus:outline-none focus:ring-2 focus:ring-red-500 placeholder:text-gray-600 w-40"
                  />
                  <button
                    type="submit"
                    disabled={inviteChecking || inviteMutation.isPending || !inviteNick.trim()}
                    className="bg-red-600 hover:bg-red-700 disabled:bg-red-900 text-white text-sm px-4 py-2
                               rounded-lg transition-colors cursor-pointer"
                  >
                    {inviteChecking ? '…' : inviteMutation.isPending ? tr('Wysyłanie…') : tr('Zaproś')}
                  </button>
                </div>
                {inviteError && <p className="text-xs text-red-400 mt-1.5">{inviteError}</p>}
              </form>
            )}
          </div>
        </div>

        {/* Add class form (organizer only) */}
        {isOrganizer && addingClass && (
          <form
            onSubmit={handleAddClass}
            className="mb-6 bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{tr('Nowa klasa')}</h2>
              <button
                type="button"
                onClick={() => { setAddingClass(false); setAddClassError(null) }}
                className="text-xs text-gray-600 hover:text-red-400 cursor-pointer"
              >
                {tr('Anuluj')}
              </button>
            </div>

            <VehicleClassFields
              value={newClass}
              onChange={(patch) => setNewClass((prev) => ({ ...prev, ...patch }))}
            />

            {addClassError && <p className="text-xs text-red-400">{addClassError}</p>}

            <button
              type="submit"
              disabled={addClassMutation.isPending}
              className="bg-red-600 hover:bg-red-700 disabled:bg-red-900 text-white text-sm font-semibold
                         px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              {addClassMutation.isPending ? tr('Zapisywanie…') : tr('Dodaj klasę')}
            </button>
          </form>
        )}

        {/* Vehicle class tabs */}
        {event.vehicleClasses.length > 0 ? (
          <>
            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              {event.vehicleClasses.map((vc) => (
                <button
                  key={vc.id}
                  onClick={() => setSelectedClassId(vc.id)}
                  className={`shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    (activeClassId === vc.id)
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {vc.name}
                  {[range(vc.minCc, vc.maxCc, 'cc'), range(vc.minHp, vc.maxHp, 'KM')]
                    .filter(Boolean)
                    .map((label) => (
                      <span key={label} className="ml-1.5 text-xs opacity-70">{label}</span>
                    ))}
                </button>
              ))}
              {isOrganizer && !addingClass && (
                <button
                  onClick={() => setAddingClass(true)}
                  className="shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer
                             border border-dashed border-gray-700 text-gray-400 hover:text-white hover:border-gray-500"
                >
                  {tr('+ Dodaj klasę')}
                </button>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <p className="text-gray-500 text-sm">{tr('Brak wyników w tej klasie.')}</p>
            ) : (
              <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                      <th className="text-left px-4 py-3 w-10">#</th>
                      <th className="text-left px-4 py-3">{tr('Kierowca')}</th>
                      <th className="text-left px-4 py-3">{tr('Pojazd')}</th>
                      <th className="text-right px-4 py-3">{tr('Max km/h')}</th>
                      <th className="text-right px-4 py-3">{tr('Czas')}</th>
                      <th className="px-4 py-3" aria-label={tr('Akcje')} />
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((lap, i) => (
                      <tr
                        key={lap.id}
                        className={`border-b border-gray-800 last:border-0 ${
                          lap.driverNickname === nick ? 'bg-red-950/30' : 'hover:bg-gray-800/40'
                        }`}
                      >
                        <td className="px-4 py-3">
                          {i === 0 ? (
                            <span className="text-yellow-400 font-bold">1</span>
                          ) : (
                            <span className="text-gray-500 font-mono">{i + 1}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {lap.driverNickname}
                          {lap.driverNickname === nick && (
                            <span className="ml-2 text-xs text-red-400">{tr('(Ty)')}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-400">
                          {lap.vehicle?.brand} {lap.vehicle?.model}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-400 text-xs font-mono">
                          {lap.maxSpeedKmh?.toFixed(0) ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-red-400">
                          {formatLapTime(lap.lapDurationMs)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {(isOrganizer || lap.driverNickname === nick) && (
                            <ConfirmButton label={tr('Usuń')} question={tr('Usunąć ten czas?')}
                              disabled={removeLap.isPending} onConfirm={() => removeLap.mutate(lap.id)} />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-gray-500 text-sm">{tr('Ten event nie ma zdefiniowanych klas pojazdów.')}</p>
            {isOrganizer && !addingClass && (
              <button
                onClick={() => setAddingClass(true)}
                className="text-sm text-red-400 hover:text-red-300 cursor-pointer"
              >
                {tr('+ Dodaj klasę')}
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">{tr('Ładowanie…')}</p>
    </div>
  )
}
