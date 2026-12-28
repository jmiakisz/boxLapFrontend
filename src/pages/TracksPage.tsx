import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useState, useMemo } from 'react'
import { getTracks } from '../api/tracks'
import AccountMenu from '../components/AccountMenu'
import type { Track } from '../types'

export default function TracksPage() {
  const { data: tracks, isLoading, isError } = useQuery({
    queryKey: ['tracks'],
    queryFn: getTracks,
  })

  const [showUnofficial, setShowUnofficial] = useState(false)
  const [search, setSearch] = useState('')
  const [country, setCountry] = useState('')

  const countries = useMemo(() => {
    if (!tracks) return []
    const set = new Set(tracks.map((t) => t.country).filter((c): c is string => !!c))
    return [...set].sort((a, b) => a.localeCompare(b, 'pl'))
  }, [tracks])

  const filtered = useMemo(() => {
    if (!tracks) return []
    return tracks.filter((t) => {
      if (!showUnofficial && !t.verified) return false
      if (country && t.country !== country) return false
      if (search && !t.name.toLowerCase().includes(search.toLowerCase()) &&
          !(t.country ?? '').toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [tracks, showUnofficial, search, country])

  const unofficialCount = tracks?.filter((t) => !t.verified).length ?? 0

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-lg">BoxLap</span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/events" className="text-sm text-gray-300 hover:text-white transition-colors">
            Moje eventy
          </Link>
          <AccountMenu />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold mb-2">Rekordy torów</h1>
        <p className="text-gray-400 mb-6">Wybierz tor, żeby zobaczyć leaderboard</p>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <input
            type="text"
            placeholder="Szukaj toru lub kraju…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-gray-900 border border-gray-800 text-white text-sm rounded-lg px-3.5 py-2
                       focus:outline-none focus:ring-2 focus:ring-red-500 placeholder:text-gray-600 w-64"
          />

          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="bg-gray-900 border border-gray-800 text-white text-sm rounded-lg px-3.5 py-2
                       focus:outline-none focus:ring-2 focus:ring-red-500 cursor-pointer"
          >
            <option value="">Wszystkie kraje</option>
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowUnofficial((v) => !v)}
            className={`flex items-center gap-2 text-sm px-4 py-2 rounded-lg border transition-colors cursor-pointer ${
              showUnofficial
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-600 hover:text-white'
            }`}
          >
            <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
              showUnofficial ? 'bg-red-600 border-red-600' : 'border-gray-600'
            }`}>
              {showUnofficial && (
                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            Nieoficjalne
            {unofficialCount > 0 && (
              <span className="text-xs text-gray-500">({unofficialCount})</span>
            )}
          </button>

          {(search || showUnofficial || country) && (
            <span className="text-sm text-gray-500">
              {filtered.length} {trackWord(filtered.length)}
            </span>
          )}
        </div>

        {isLoading && <p className="text-gray-400">Ładowanie…</p>}
        {isError && <p className="text-red-400">Błąd ładowania torów.</p>}

        {!isLoading && !isError && filtered.length === 0 && (
          <p className="text-gray-500 text-sm">Brak torów pasujących do filtrów.</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((track) => (
            <TrackCard key={track.id} track={track} />
          ))}
        </div>
      </main>
    </div>
  )
}

function trackWord(n: number): string {
  if (n === 1) return 'tor'
  const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
  return few ? 'tory' : 'torów'
}

function TrackCard({ track }: { track: Track }) {
  return (
    <Link
      to={`/tracks/${track.id}`}
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-red-600 transition-colors group"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h2 className="font-semibold text-lg group-hover:text-red-400 transition-colors">
            {track.name}
          </h2>
          <p className="text-sm text-gray-400 mt-0.5">{track.country}</p>
        </div>
        {track.verified ? (
          <span className="text-xs bg-green-900 text-green-400 px-2 py-0.5 rounded-full shrink-0">
            oficjalny
          </span>
        ) : (
          <span className="text-xs bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full shrink-0">
            nieoficjalny
          </span>
        )}
      </div>
      {track.lengthMeters && (
        <p className="text-sm text-gray-500">
          {(track.lengthMeters / 1000).toFixed(2)} km
        </p>
      )}
      {track.description && (
        <p className="text-sm text-gray-600 mt-2 line-clamp-2">{track.description}</p>
      )}
    </Link>
  )
}
