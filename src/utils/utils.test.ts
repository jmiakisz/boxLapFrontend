import { describe, expect, it } from 'vitest'
import type { TrackPoint } from '../types'
import { delta, niceTicks, SAMPLES, toSeries } from './lapMath'
import { formatLapTime, toLocalInput } from './time'

/** Prosta 1 km na północ ze stałą prędkością. */
const straight = (seconds: number, count = 50): TrackPoint[] =>
  Array.from({ length: count + 1 }, (_, i) => ({
    lat: 53 + (i / count) * (1000 / 111_195),
    lon: 23,
    speedKmh: 3600 / seconds,
    accelLongG: 0,
    accelLatG: 0,
    millis: 5000 + (i / count) * seconds * 1000,
  }))

describe('czas', () => {
  it('zaokrągla bez "1000" w milisekundach', () => {
    expect(formatLapTime(59_999.6)).toBe('1:00.000')
    expect(formatLapTime(61_005)).toBe('1:01.005')
  })
  it('pole datetime-local wraca do tej samej chwili', () => {
    const iso = '2026-07-01T10:30:00.000Z'
    expect(new Date(toLocalInput(iso)).toISOString()).toBe(iso)
  })
})

describe('okrążenie', () => {
  it('liczy dystans i skaluje czas do zmierzonego', () => {
    const s = toSeries(straight(40), 41_000)!
    expect(s.km[SAMPLES]).toBeCloseTo(1, 2)
    expect(s.timeS[SAMPLES]).toBeCloseTo(41, 5)
    expect(s.speed[200]).toBeCloseTo(90, 5)
  })
  it('strata rośnie po drodze, także przy innej liczbie punktów', () => {
    const d = delta(toSeries(straight(42), 42_000)!, toSeries(straight(40, 123), 40_000)!)
    expect(d[0]).toBeCloseTo(0, 5)
    expect(d[SAMPLES / 2]).toBeCloseTo(1, 1)
    expect(d[SAMPLES]).toBeCloseTo(2, 5)
  })
  it('brak śladu i ślad z postoju nie psują strony', () => {
    expect(toSeries(null, 1000)).toBeNull()
    expect(toSeries(straight(40).map((p) => ({ ...p, lat: 53 })), 40_000)).toBeNull()
  })
  it('oś obejmuje dane', () => {
    expect(niceTicks(63, 187)).toEqual([50, 100, 150, 200])
    expect(niceTicks(-0.3, 1.2)[0]).toBeLessThanOrEqual(-0.3)
  })
})
