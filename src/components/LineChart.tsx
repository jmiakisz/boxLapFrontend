import { locale } from '../i18n'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { niceTicks } from '../utils/lapMath'

export interface ChartSeries {
  name: string
  color: string
  values: number[]
}

interface Props {
  title: string
  unit: string
  x: number[] // kilometry, rosnąco i w równych odstępach
  series: ChartSeries[]
  format: (v: number) => string
  height?: number
  zeroLine?: boolean
  hover: number | null
  onHover: (index: number | null) => void
}

const M = { top: 10, right: 12, bottom: 24, left: 44 }

export default function LineChart({ title, unit, x, series, format, height = 220, zeroLine, hover, onHover }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)

  useEffect(() => {
    if (!box.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  const all = series.flatMap((s) => s.values)
  const ticks = niceTicks(Math.min(...all, zeroLine ? 0 : Infinity), Math.max(...all, zeroLine ? 0 : -Infinity))
  const lo = ticks[0]
  const hi = ticks[ticks.length - 1]
  const last = x.length - 1
  const px = (i: number) => M.left + (i / last) * (width - M.left - M.right)
  const py = (v: number) => M.top + ((hi - v) / (hi - lo)) * (height - M.top - M.bottom)
  const path = (values: number[]) => values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join('')
  const xTicks = niceTicks(0, x[last], width < 420 ? 3 : 6).filter((t) => t <= x[last])

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const left = e.currentTarget.getBoundingClientRect().left
    const f = (e.clientX - left - M.left) / (width - M.left - M.right)
    onHover(Math.round(Math.min(1, Math.max(0, f)) * last))
  }
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 4 : e.key === 'ArrowLeft' ? -4 : 0
    if (!step) return
    e.preventDefault()
    onHover(Math.min(last, Math.max(0, (hover ?? 0) + step)))
  }

  return (
    <figure className="space-y-2">
      <figcaption className="text-sm font-semibold text-gray-300">
        {title} <span className="font-normal text-gray-400">({unit})</span>
      </figcaption>
      <div ref={box} className="relative">
        <svg width={width} height={height} role="img" aria-label={title} tabIndex={0}
          className="block touch-pan-y outline-none focus-visible:ring-1 focus-visible:ring-gray-500 rounded"
          onPointerMove={move} onPointerDown={move} onPointerLeave={() => onHover(null)}
          onKeyDown={key} onBlur={() => onHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={py(t)} y2={py(t)}
                stroke={zeroLine && t === 0 ? '#6a7282' : '#1e2939'} />
              <text x={M.left - 8} y={py(t) + 4} textAnchor="end" fontSize={11} fill="#99a1af">
                {Number(t.toFixed(3)).toLocaleString(locale())}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} x={px((t / x[last]) * last)} y={height - 6} textAnchor="middle" fontSize={11} fill="#99a1af">
              {t.toLocaleString(locale(), { maximumFractionDigits: 2 })} km
            </text>
          ))}
          {hover !== null && (
            <line x1={px(hover)} x2={px(hover)} y1={M.top} y2={height - M.bottom} stroke="#6a7282" />
          )}
          {series.map((s) => (
            <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
          ))}
          {hover !== null && series.map((s) => (
            <circle key={s.name} cx={px(hover)} cy={py(s.values[hover])} r={4} fill={s.color}
              stroke="#101828" strokeWidth={2} />
          ))}
        </svg>
        {hover !== null && (
          <div className="absolute top-1 pointer-events-none bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs whitespace-nowrap z-10"
            style={px(hover) > width / 2 ? { right: width - px(hover) + 10 } : { left: px(hover) + 10 }}>
            <p className="text-gray-400 mb-1">{x[hover].toFixed(2)} km</p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center gap-2">
                <span className="w-3 h-0.5 shrink-0" style={{ background: s.color }} />
                <strong className="text-white">{format(s.values[hover])}</strong>
                <span className="text-gray-400">{s.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </figure>
  )
}
