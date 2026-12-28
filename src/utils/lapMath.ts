import type { TrackPoint } from '../types'

/** Okrążenie przeliczone na równe odcinki drogi: indeks = to samo miejsce na torze. */
export interface LapSeries {
  km: number[]
  timeS: number[]
  speed: number[]
  lat: number[]
  lon: number[]
}

export const SAMPLES = 400

/**
 * Dwa przejazdy tego samego toru mają trochę inną długość (inna linia, szum GPS),
 * dlatego porównujemy je po ułamku przejechanej drogi, a nie po metrach.
 */
export function toSeries(points: TrackPoint[] | null, lapDurationMs: number): LapSeries | null {
  if (!points || points.length < 10) return null

  const dist = [0]
  for (let i = 1; i < points.length; i++) dist.push(dist[i - 1] + metres(points[i - 1], points[i]))
  const total = dist[dist.length - 1]
  const t0 = points[0].millis
  const span = points[points.length - 1].millis - t0
  if (total <= 0 || span <= 0) return null

  const out: LapSeries = { km: [], timeS: [], speed: [], lat: [], lon: [] }
  let i = 1
  for (let n = 0; n <= SAMPLES; n++) {
    const target = (total * n) / SAMPLES
    while (i < points.length - 1 && dist[i] < target) i++
    const a = points[i - 1]
    const b = points[i]
    const step = dist[i] - dist[i - 1]
    const f = step > 0 ? Math.min(1, Math.max(0, (target - dist[i - 1]) / step)) : 0
    const mix = (x: number, y: number) => x + (y - x) * f
    out.km.push(target / 1000)
    // Ślad bywa o ułamek sekundy krótszy niż zmierzony czas — skala do czasu okrążenia
    out.timeS.push(((mix(a.millis, b.millis) - t0) / span) * (lapDurationMs / 1000))
    out.speed.push(mix(a.speedKmh, b.speedKmh))
    out.lat.push(mix(a.lat, b.lat))
    out.lon.push(mix(a.lon, b.lon))
  }
  return out
}

/** Strata (+) lub zysk (−) okrążenia `lap` względem `reference` w sekundach. */
export const delta = (lap: LapSeries, reference: LapSeries) =>
  lap.timeS.map((t, i) => t - reference.timeS[i])

function metres(a: TrackPoint, b: TrackPoint) {
  const rad = Math.PI / 180
  const y = (b.lat - a.lat) * rad
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad)
  return Math.hypot(x, y) * 6_371_000
}

/** Okrągłe wartości osi obejmujące cały zakres danych. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  const raw = (max - min || 1) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw)!
  const first = Math.floor(min / step)
  const last = Math.ceil(max / step)
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
}
