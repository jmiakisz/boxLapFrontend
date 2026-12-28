import type { LapSeries } from '../utils/lapMath'
import { tr } from '../i18n'

interface Props {
  laps: { name: string; color: string; series: LapSeries }[]
  hover: number | null
}

const W = 600
const H = 380
const PAD = 20

/** Ślad przejazdu bez podkładu mapowego — nic nie jest pobierane z obcych serwerów. */
export default function LapMap({ laps, hover }: Props) {
  const lats = laps.flatMap((l) => l.series.lat)
  const lons = laps.flatMap((l) => l.series.lon)
  const [south, north] = [Math.min(...lats), Math.max(...lats)]
  const [west, east] = [Math.min(...lons), Math.max(...lons)]
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180)
  const scale = Math.min(
    (W - 2 * PAD) / ((east - west) * squeeze || 1e-6),
    (H - 2 * PAD) / (north - south || 1e-6)
  )
  const offX = (W - (east - west) * squeeze * scale) / 2
  const offY = (H - (north - south) * scale) / 2
  const at = (s: LapSeries, i: number) => ({
    x: offX + (s.lon[i] - west) * squeeze * scale,
    y: offY + (north - s.lat[i]) * scale,
  })
  const start = at(laps[0].series, 0)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block" role="img" aria-label={tr('Ślad przejazdu na torze')}>
      {laps.map((l) => (
        <polyline key={l.name} fill="none" stroke={l.color} strokeWidth={2} strokeLinejoin="round"
          points={l.series.lat.map((_, i) => { const p = at(l.series, i); return `${p.x.toFixed(1)},${p.y.toFixed(1)}` }).join(' ')} />
      ))}
      <circle cx={start.x} cy={start.y} r={5} fill="#fff" stroke="#101828" strokeWidth={2} />
      <text x={start.x + (start.x > W - 80 ? -10 : 10)} y={start.y - 8} fontSize={13} fill="#d1d5dc"
        textAnchor={start.x > W - 80 ? 'end' : 'start'}>
        Start
      </text>
      {hover !== null && laps.map((l) => {
        const p = at(l.series, hover)
        return <circle key={l.name} cx={p.x} cy={p.y} r={6} fill={l.color} stroke="#101828" strokeWidth={2} />
      })}
    </svg>
  )
}
