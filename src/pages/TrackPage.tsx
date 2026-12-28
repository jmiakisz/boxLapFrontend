import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { useState } from 'react'
import { getTrack } from '../api/tracks'
import { getLeaderboard, type LeaderboardFilters } from '../api/lapRecords'
import { formatLapTime } from '../utils/time'
import { locale, tr } from '../i18n'

type VehicleType = 'all' | 'motorcycle' | 'car'
type MotoCategory = 'all' | 'sport' | 'naked' | 'supermoto' | 'other'
type TyreType = 'all' | 'slick' | 'semiSlick' | 'uhp' | 'road'

interface Filters {
  vehicleType: VehicleType
  motoCategory: MotoCategory
  tyreType: TyreType
  minCc: string
  maxCc: string
  minHp: string
  maxHp: string
}

const DEFAULT_FILTERS: Filters = {
  vehicleType: 'all',
  motoCategory: 'all',
  tyreType: 'all',
  minCc: '',
  maxCc: '',
  minHp: '',
  maxHp: '',
}

const optionalNumber = (v: string) => (v === '' ? undefined : Number(v))

const toQuery = (f: Filters): LeaderboardFilters => ({
  type: f.vehicleType === 'all' ? undefined : f.vehicleType,
  category: f.motoCategory === 'all' ? undefined : f.motoCategory,
  tyreType: f.tyreType === 'all' ? undefined : f.tyreType,
  minCc: optionalNumber(f.minCc),
  maxCc: optionalNumber(f.maxCc),
  minHp: optionalNumber(f.minHp),
  maxHp: optionalNumber(f.maxHp),
})

export default function TrackPage() {
  const { id } = useParams<{ id: string }>()
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)

  const { data: track, isError: trackError } = useQuery({
    queryKey: ['track', id],
    queryFn: () => getTrack(id!),
    enabled: !!id,
  })

  const query = toQuery(filters)
  const { data: records = [], isLoading, isError } = useQuery({
    queryKey: ['lap-records', id, query],
    queryFn: () => getLeaderboard(id!, query),
    enabled: !!id,
    placeholderData: keepPreviousData, // bez migania tabeli przy zmianie filtra
  })

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }))

  const activeFilterCount = Object.entries(filters).filter(([k, v]) => {
    if (k === 'motoCategory' && filters.vehicleType !== 'motorcycle') return false
    return v !== DEFAULT_FILTERS[k as keyof Filters] && v !== ''
  }).length

  if (trackError) {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6 space-y-3">
        <p className="text-red-400">{tr('Nie udało się wczytać toru — mógł zostać usunięty.')}</p>
        <Link to="/tracks" className="text-sm text-gray-400 hover:text-white">{tr('← Tory')}</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link to="/tracks" className="text-sm text-gray-400 hover:text-white transition-colors">
          {tr('← Tory')}
        </Link>
        {track && (
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-lg">{track.name}</h1>
            {track.verified && (
              <span className="text-xs bg-green-900 text-green-400 px-2 py-0.5 rounded-full">
                {tr('oficjalny')}
              </span>
            )}
            {track.lengthMeters && (
              <span className="text-xs text-gray-500">
                {(track.lengthMeters / 1000).toFixed(2)} km
              </span>
            )}
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row gap-8">
        {/* Filters sidebar */}
        <aside className="md:w-56 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-300">{tr('Filtry')}</h2>
            {activeFilterCount > 0 && (
              <button
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
              >
                {tr('Wyczyść (')}{activeFilterCount})
              </button>
            )}
          </div>

          <div className="space-y-5">
            {/* Vehicle type */}
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">{tr('Pojazd')}</label>
              <div className="flex flex-wrap md:flex-col gap-1">
                {(['all', 'motorcycle', 'car'] as VehicleType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      set('vehicleType', t)
                      if (t !== 'motorcycle') set('motoCategory', 'all')
                    }}
                    className={`text-left text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      filters.vehicleType === t
                        ? 'bg-red-600 text-white'
                        : 'text-gray-400 hover:bg-gray-800'
                    }`}
                  >
                    {t === 'all' ? tr('Wszystkie') : t === 'motorcycle' ? tr('Motocykle') : tr('Samochody')}
                  </button>
                ))}
              </div>
            </div>

            {/* Moto category */}
            {filters.vehicleType === 'motorcycle' && (
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">{tr('Kategoria')}</label>
                <div className="flex flex-wrap md:flex-col gap-1">
                  {(['all', 'sport', 'naked', 'supermoto', 'other'] as MotoCategory[]).map((c) => (
                    <button
                      key={c}
                      onClick={() => set('motoCategory', c)}
                      className={`text-left text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        filters.motoCategory === c
                          ? 'bg-red-600 text-white'
                          : 'text-gray-400 hover:bg-gray-800'
                      }`}
                    >
                      {c === 'all' ? tr('Wszystkie') : c === 'sport' ? 'Sport' : c === 'naked' ? 'Naked' : c === 'supermoto' ? 'Supermoto' : tr('Inne')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tyre type */}
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">{tr('Opony')}</label>
              <div className="flex flex-wrap md:flex-col gap-1">
                {(['all', 'slick', 'semiSlick', 'uhp', 'road'] as TyreType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => set('tyreType', t)}
                    className={`text-left text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      filters.tyreType === t
                        ? 'bg-red-600 text-white'
                        : 'text-gray-400 hover:bg-gray-800'
                    }`}
                  >
                    {t === 'all' ? tr('Wszystkie') : t === 'slick' ? 'Slick' : t === 'semiSlick' ? 'Semi-slick' : t === 'uhp' ? 'UHP' : tr('Drogowe')}
                  </button>
                ))}
              </div>
            </div>

            {/* Displacement */}
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">{tr('Pojemność (cc)')}</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="min"
                  value={filters.minCc}
                  onChange={(e) => set('minCc', e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                             focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
                />
                <input
                  type="number"
                  placeholder="max"
                  value={filters.maxCc}
                  onChange={(e) => set('maxCc', e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                             focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
                />
              </div>
            </div>

            {/* Power */}
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">{tr('Moc (KM)')}</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="min"
                  value={filters.minHp}
                  onChange={(e) => set('minHp', e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                             focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
                />
                <input
                  type="number"
                  placeholder="max"
                  value={filters.maxHp}
                  onChange={(e) => set('maxHp', e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-2.5 py-1.5
                             focus:outline-none focus:ring-1 focus:ring-red-500 placeholder:text-gray-600"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Leaderboard */}
        <section className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              Leaderboard
              {activeFilterCount > 0 && (
                <span className="ml-2 text-sm text-gray-400 font-normal">
                  {tr('(filtry aktywne, wyników:')}{' '}{records.length})
                </span>
              )}
            </h2>
          </div>

          {isLoading && <p className="text-gray-400 text-sm">{tr('Ładowanie…')}</p>}

          {isError && <p className="text-red-400 text-sm">{tr('Błąd ładowania czasów.')}</p>}

          {!isLoading && !isError && records.length === 0 && (
            <p className="text-gray-500 text-sm">{activeFilterCount > 0
                ? tr('Brak rekordów pasujących do filtrów.')
                : tr('Nikt jeszcze nie wysłał czasu na tym torze.')}</p>
          )}

          {records.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                    <th className="text-left px-4 py-3 w-10">#</th>
                    <th className="text-left px-4 py-3">{tr('Kierowca')}</th>
                    <th className="text-left px-4 py-3">{tr('Pojazd')}</th>
                    <th className="text-left px-4 py-3">{tr('Opony')}</th>
                    <th className="text-right px-4 py-3">{tr('Poj.')}</th>
                    <th className="text-right px-4 py-3">{tr('Moc')}</th>
                    <th className="text-right px-4 py-3">{tr('Max km/h')}</th>
                    <th className="text-right px-4 py-3">{tr('Data')}</th>
                    <th className="text-right px-4 py-3">{tr('Czas')}</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec, i) => (
                    <tr key={rec.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/40">
                      <td className="px-4 py-3 text-gray-500 font-mono">{i + 1}</td>
                      <td className="px-4 py-3 font-medium">{rec.driverNickname}</td>
                      <td className="px-4 py-3 text-gray-300">
                        {rec.vehicle?.brand} {rec.vehicle?.model}
                        {rec.vehicle?.motoCategory && (
                          <span className="ml-1.5 text-xs text-gray-500">{rec.vehicle.motoCategory}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {rec.vehicle?.tyreType ? (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            rec.vehicle.tyreType === 'slick'
                              ? 'bg-red-950 text-red-400'
                              : rec.vehicle.tyreType === 'semiSlick'
                              ? 'bg-orange-950 text-orange-400'
                              : 'bg-gray-800 text-gray-400'
                          }`}>
                            {rec.vehicle.tyreType === 'semiSlick' ? 'semi-slick' : rec.vehicle.tyreType}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400 font-mono text-xs">
                        {rec.vehicle?.displacementCc ? `${rec.vehicle.displacementCc}cc` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400 font-mono text-xs">
                        {rec.vehicle?.powerHp ? `${rec.vehicle.powerHp}KM` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400 text-xs">
                        {rec.maxSpeedKmh?.toFixed(0) ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 text-xs whitespace-nowrap">
                        {rec.recordedAt ? new Date(rec.recordedAt).toLocaleDateString(locale()) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-red-400">
                        <Link to={`/laps/${rec.id}`} title={tr('Mapa i wykres')}
                          className="hover:text-red-300 underline underline-offset-4">
                          {formatLapTime(rec.lapDurationMs)}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
