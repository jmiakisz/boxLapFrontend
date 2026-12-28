import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'react-router-dom'
import { getLap, getLeaderboard } from '../api/lapRecords'
import { getTrack } from '../api/tracks'
import LapMap from '../components/LapMap'
import LineChart from '../components/LineChart'
import Page from '../components/Page'
import { cardClass, sectionTitle } from '../components/ui'
import { errorMessage } from '../utils/errors'
import { delta, SAMPLES, toSeries } from '../utils/lapMath'
import { formatDate, formatLapTime } from '../utils/time'
import { tr } from '../i18n'

// Para sprawdzona pod kątem daltonizmu na tle kart
const LAP_COLOR = '#3987e5'
const REF_COLOR = '#d95926'

const signed = (s: number) => `${s >= 0 ? '+' : '−'}${Math.abs(s).toFixed(2)} s`
const kmh = (v: number) => `${v.toFixed(0)} km/h`

/** /laps/:id?vs=<inne okrążenie | none>; domyślnie porównanie z rekordem toru */
export default function LapPage() {
  const { id } = useParams<{ id: string }>()
  const [params, setParams] = useSearchParams()
  const [hover, setHover] = useState<number | null>(null)

  const { data: lap, isLoading, error } = useQuery({ queryKey: ['lap', id], queryFn: () => getLap(id!) })
  const { data: track } = useQuery({
    queryKey: ['track', lap?.trackId], queryFn: () => getTrack(lap!.trackId), enabled: !!lap,
  })
  const { data: board = [] } = useQuery({
    queryKey: ['lap-records', lap?.trackId, {}], queryFn: () => getLeaderboard(lap!.trackId), enabled: !!lap,
  })
  const traced = board.filter((r) => r.hasTrace !== false)
  const others = traced.filter((r) => r.id !== id)
  const wanted = params.get('vs')
  // Rekordzisty nie ma z kim domyślnie porównać
  const vs = wanted === 'none' ? null : wanted ?? (traced[0] && traced[0].id !== id ? traced[0].id : null)
  const { data: ref } = useQuery({ queryKey: ['lap', vs], queryFn: () => getLap(vs!), enabled: !!vs })

  const series = useMemo(() => lap && toSeries(lap.smoothedPoints, lap.lapDurationMs), [lap])
  const refSeries = useMemo(() => ref && toSeries(ref.smoothedPoints, ref.lapDurationMs), [ref])

  const back = lap ? { to: `/tracks/${lap.trackId}`, label: track?.name ?? tr('Tor') } : undefined
  if (isLoading) return <Page title={tr('Okrążenie')}><p className="text-gray-400">{tr('Ładowanie…')}</p></Page>
  if (!lap) {
    return <Page title={tr('Okrążenie')}><p className="text-red-400">{errorMessage(error, tr('Nie znaleziono okrążenia.'))}</p></Page>
  }

  const lapName = lap.driverNickname
  const refName = ref ? (ref.driverNickname === lapName ? `${ref.driverNickname} ${tr('(drugi czas)')}` : ref.driverNickname) : ''
  const comparing = !!series && !!refSeries
  const diff = comparing ? delta(series, refSeries) : null
  const rows = series ? Array.from({ length: 11 }, (_, i) => (i * SAMPLES) / 10) : []

  return (
    <Page title={`${lapName} · ${formatLapTime(lap.lapDurationMs)}`} back={back}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {[
            [tr('Pojazd'), [lap.vehicle?.brand, lap.vehicle?.model].filter(Boolean).join(' ') || '—'],
            [tr('Prędkość maks.'), kmh(lap.maxSpeedKmh)],
            [tr('Data'), formatDate(lap.recordedAt)],
          ].map(([k, v]) => (
            <div key={k}><dt className="text-xs text-gray-400">{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        {others.length > 0 && (
          <label className="text-xs text-gray-400 space-y-1">
            <span className="block">{tr('Porównaj z')}</span>
            <select value={vs ?? 'none'} onChange={(e) => setParams({ vs: e.target.value }, { replace: true })}
              className="bg-gray-900 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 max-w-64">
              <option value="none">{tr('Bez porównania')}</option>
              {others.map((r) => (
                <option key={r.id} value={r.id}>{r.driverNickname} · {formatLapTime(r.lapDurationMs)}</option>
              ))}
              {vs && !others.some((r) => r.id === vs) && <option value={vs}>{refName || '…'}</option>}
            </select>
          </label>
        )}
      </div>

      {!series ? (
        <p className="text-gray-400 text-sm">{tr('To okrążenie nie ma zapisanego śladu GPS.')}</p>
      ) : (
        <>
          {comparing && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {[[lapName, LAP_COLOR, lap.lapDurationMs], [refName, REF_COLOR, ref!.lapDurationMs]].map(([n, c, ms]) => (
                <span key={n} className="flex items-center gap-2">
                  <span className="w-4 h-0.5" style={{ background: c as string }} />
                  {n} <span className="text-gray-400 font-mono">{formatLapTime(ms as number)}</span>
                </span>
              ))}
            </div>
          )}
          {vs && ref && !refSeries && (
            <p className="text-sm text-gray-400">{tr('Wybrane do porównania okrążenie nie ma śladu GPS.')}</p>
          )}
          <section className={cardClass}>
            <LapMap hover={hover} laps={[
              ...(comparing ? [{ name: refName, color: REF_COLOR, series: refSeries }] : []),
              { name: lapName, color: LAP_COLOR, series },
            ]} />
          </section>
          <section className={`${cardClass} space-y-8`}>
            <LineChart title={tr('Prędkość')} unit="km/h" x={series.km} hover={hover} onHover={setHover} format={kmh}
              series={[
                { name: lapName, color: LAP_COLOR, values: series.speed },
                ...(comparing ? [{ name: refName, color: REF_COLOR, values: refSeries.speed }] : []),
              ]} />
            {diff && (
              <LineChart title={tr('Strata do: {name}', { name: refName })} unit={tr('sekundy, poniżej zera = zysk')} x={series.km}
                hover={hover} onHover={setHover} format={signed} height={160} zeroLine
                series={[{ name: lapName, color: LAP_COLOR, values: diff }]} />
            )}
          </section>
          <details className={cardClass}>
            <summary className={`${sectionTitle} cursor-pointer`}>{tr('Dane w tabeli')}</summary>
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-sm text-right">
                <thead className="text-xs text-gray-400">
                  <tr>
                    <th className="py-2 text-left">{tr('Dystans')}</th>
                    <th className="py-2">{lapName}</th>
                    {comparing && <><th className="py-2">{refName}</th><th className="py-2">{tr('Strata')}</th></>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((i) => (
                    <tr key={i} className="border-t border-gray-800">
                      <td className="py-2 text-left text-gray-400">{series.km[i].toFixed(2)} km</td>
                      <td className="py-2">{kmh(series.speed[i])}</td>
                      {comparing && diff && (
                        <><td className="py-2">{kmh(refSeries.speed[i])}</td><td className="py-2">{signed(diff[i])}</td></>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Page>
  )
}
