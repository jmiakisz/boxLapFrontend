import { locale } from '../i18n'
export function formatLapTime(ms: number): string {
  // Zaokrąglenie na początku — inaczej 59999.6 dawało "0:59.1000"
  const total = Math.round(ms)
  const minutes = Math.floor(total / 60_000)
  const seconds = Math.floor(total / 1000) % 60
  const millis = total % 1000
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`
}

/** ISO → wartość pola datetime-local w czasie lokalnym. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString(locale()) : '—'
}
