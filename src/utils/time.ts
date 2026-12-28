export function formatLapTime(ms: number): string {
  // Zaokrąglenie na początku — inaczej 59999.6 dawało "0:59.1000"
  const total = Math.round(ms)
  const minutes = Math.floor(total / 60_000)
  const seconds = Math.floor(total / 1000) % 60
  const millis = total % 1000
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`
}
