import axios from 'axios'

/** Komunikat z backendu ({ message }), a gdy go nie ma — tekst zastępczy. */
export function errorMessage(err: unknown, fallback: string): string {
  if (!axios.isAxiosError(err)) return fallback
  if (!err.response) return 'Brak połączenia z serwerem.'
  const message = (err.response.data as { message?: unknown } | undefined)?.message
  return typeof message === 'string' && message ? message : fallback
}
