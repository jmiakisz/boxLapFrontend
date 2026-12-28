import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getEvents, acceptEvent, declineEvent } from '../api/events'
import AccountMenu from '../components/AccountMenu'
import { useAuthStore } from '../store/authStore'
import { errorMessage } from '../utils/errors'
import { locale, tr } from '../i18n'

export default function EventsPage() {
  const nick = useAuthStore((s) => s.nickname)!
  const qc = useQueryClient()

  const { data: events = [], isLoading, isError } = useQuery({
    queryKey: ['events', nick],
    queryFn: getEvents,
  })

  const accept = useMutation({
    mutationFn: (eventId: string) => acceptEvent(eventId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events', nick] }),
  })

  const decline = useMutation({
    mutationFn: (eventId: string) => declineEvent(eventId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events', nick] }),
  })

  const pending = accept.isPending || decline.isPending
  const actionError = accept.error ?? decline.error

  const now = new Date()

  const organized = events.filter((e) => e.organizerNick === nick)
  const invited = events.filter(
    (e) => e.organizerNick !== nick && (e.invitedNicks.includes(nick) || e.acceptedNicks.includes(nick) || e.declinedNicks.includes(nick))
  )

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/tracks" className="text-sm text-gray-400 hover:text-white transition-colors">
            {tr('← Leaderboard')}
          </Link>
          <span className="text-gray-700">|</span>
          <span className="font-semibold">{tr('Moje eventy')}</span>
        </div>
        <div className="flex items-center gap-4">
          <AccountMenu />
          <Link
            to="/events/create"
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {tr('+ Nowy event')}
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-10">
        {isLoading && <p className="text-gray-400">{tr('Ładowanie…')}</p>}

        {isError && <p className="text-red-400">{tr('Błąd ładowania eventów.')}</p>}
        {actionError && (
          <p className="text-red-400 text-sm">{errorMessage(actionError, tr('Nie udało się zapisać odpowiedzi.'))}</p>
        )}

        {!isLoading && !isError && events.length === 0 && (
          <p className="text-gray-500">{tr('Nie masz jeszcze żadnych eventów.')}</p>
        )}

        {organized.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
              {tr('Organizuję')}
            </h2>
            <EventList events={organized} nick={nick} now={now} pending={pending}
              onAccept={accept.mutate} onDecline={decline.mutate} />
          </section>
        )}

        {invited.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
              {tr('Zaproszenia')}
            </h2>
            <EventList events={invited} nick={nick} now={now} pending={pending}
              onAccept={accept.mutate} onDecline={decline.mutate} />
          </section>
        )}
      </main>
    </div>
  )
}

function EventList({
  events,
  nick,
  now,
  pending,
  onAccept,
  onDecline,
}: {
  events: import('../types').Event[]
  nick: string
  now: Date
  pending: boolean
  onAccept: (id: string) => void
  onDecline: (id: string) => void
}) {
  return (
    <div className="space-y-3">
      {events.map((event) => {
        const isActive = new Date(event.startAt) <= now && now < new Date(event.endAt)
        const isPast = now >= new Date(event.endAt)
        const isAccepted = event.acceptedNicks.includes(nick)
        const isDeclined = event.declinedNicks.includes(nick)
        const isInvited = event.invitedNicks.includes(nick)
        const isOrganizer = event.organizerNick === nick

        return (
          <div key={event.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className="font-semibold text-base truncate">{event.name}</h3>
                  {isActive && (
                    <span className="text-xs bg-red-900 text-red-400 px-2 py-0.5 rounded-full shrink-0 animate-pulse">
                      LIVE
                    </span>
                  )}
                  {isPast && (
                    <span className="text-xs bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full shrink-0">
                      {tr('zakończony')}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-400">
                  {new Date(event.startAt).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}
                  {' • '}
                  {new Date(event.startAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}
                  {' – '}
                  {new Date(event.endAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}
                </p>
                {!isOrganizer && (
                  <p className="text-xs text-gray-500 mt-0.5">{tr('org.')} {event.organizerNick}</p>
                )}
                {isOrganizer && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {event.acceptedNicks.length}{' '}{tr('zaakceptowanych ·')}{' '}{event.invitedNicks.length}{' '}{tr('zaproszonych')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isPast && (isOrganizer || isInvited || isAccepted || isDeclined) && (
                  <>
                    <button
                      onClick={() => onAccept(event.id)}
                      disabled={pending || isAccepted}
                      className={`text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        isAccepted
                          ? 'bg-green-900 text-green-400 opacity-60'
                          : 'bg-green-900 text-green-400 hover:bg-green-800'
                      }`}
                    >
                      {isAccepted ? tr('✓ Jadę') : tr('Jadę')}
                    </button>
                    <button
                      onClick={() => onDecline(event.id)}
                      disabled={pending || isDeclined}
                      className={`text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        isDeclined
                          ? 'bg-gray-800 text-gray-600'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                      }`}
                    >
                      {isDeclined ? tr('✕ Nie jadę') : tr('Nie jadę')}
                    </button>
                  </>
                )}
                <Link
                  to={`/events/${event.id}`}
                  className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors"
                >
                  {tr('Szczegóły →')}
                </Link>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
