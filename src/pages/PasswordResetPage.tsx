import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { forgotPassword, resetPassword, verifyEmail } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import { errorMessage } from '../utils/errors'

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-gray-800 border border-gray-700 text-white text-sm ' +
  'focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent placeholder:text-gray-500'
const buttonClass =
  'w-full bg-red-600 hover:bg-red-700 disabled:bg-red-900 text-white text-sm font-semibold py-2.5 ' +
  'rounded-lg transition-colors duration-150 cursor-pointer'

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-8 text-sm text-gray-300 space-y-4">
          <h1 className="text-xl font-bold text-white">{title}</h1>
          {children}
        </div>
        <p className="text-center mt-6">
          <Link to="/login" className="text-sm text-gray-500 hover:text-white transition-colors">
            Wróć do logowania
          </Link>
        </p>
      </div>
    </div>
  )
}

const ErrorBox = ({ text }: { text: string }) => (
  <div className="text-red-400 bg-red-950 rounded-lg px-3.5 py-2.5">{text}</div>
)

/** /forgot — prośba o link */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError(errorMessage(err, 'Nie udało się wysłać linku.'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <Card title="Sprawdź pocztę">
        <p>
          Jeśli istnieje konto z adresem {email}, wysłaliśmy na nie link do zmiany hasła. Link działa
          30 minut. Nie widzisz maila? Zajrzyj do spamu.
        </p>
      </Card>
    )
  }

  return (
    <Card title="Nie pamiętasz hasła?">
      <form onSubmit={submit} className="space-y-4">
        <p>Podaj email konta. Wyślemy link do ustawienia nowego hasła.</p>
        <input type="email" required autoComplete="email" aria-label="Email" placeholder="jan@example.com"
          value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        {error && <ErrorBox text={error} />}
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? 'Wysyłanie…' : 'Wyślij link'}
        </button>
      </form>
    </Card>
  )
}

/** /reset#<token> — nowe hasło z linku w mailu */
export function ResetPasswordPage() {
  const token = window.location.hash.slice(1)
  const logout = useAuthStore((s) => s.logout)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== repeat) {
      setError('Hasła nie są identyczne.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await resetPassword(token, password)
      logout() // stary token przestał działać
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, 'Nie udało się zmienić hasła.'))
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <Card title="Hasło zmienione">
        <p>Zaloguj się nowym hasłem na stronie i w appce. Na innych urządzeniach nastąpiło wylogowanie.</p>
      </Card>
    )
  }

  if (!token) {
    return (
      <Card title="Niepełny link">
        <p>Otwórz link prosto z maila albo poproś o nowy.</p>
        <Link to="/forgot" className="text-red-400 hover:text-red-300">Wyślij nowy link</Link>
      </Card>
    )
  }

  return (
    <Card title="Ustaw nowe hasło">
      <form onSubmit={submit} className="space-y-4">
        <input type="password" required minLength={6} maxLength={200} autoComplete="new-password"
          aria-label="Nowe hasło" placeholder="Nowe hasło (min. 6 znaków)"
          value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        <input type="password" required autoComplete="new-password"
          aria-label="Powtórz hasło" placeholder="Powtórz hasło"
          value={repeat} onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
        {error && <ErrorBox text={error} />}
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? 'Zapisywanie…' : 'Zmień hasło'}
        </button>
      </form>
    </Card>
  )
}

/** /verify#<token> — potwierdzenie adresu. Przycisk, bo skanery poczty same otwierają linki. */
export function VerifyEmailPage() {
  const token = window.location.hash.slice(1)
  const qc = useQueryClient()
  const verify = useMutation({
    mutationFn: () => verifyEmail(token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  })
  if (verify.isSuccess) {
    return <Card title="Adres potwierdzony"><p>Dziękujemy. Zaproszenia na eventy będą przychodzić na ten adres.</p></Card>
  }
  return (
    <Card title="Potwierdź adres email">
      {!token && <p>Otwórz link prosto z maila.</p>}
      {verify.isError && <ErrorBox text={errorMessage(verify.error, 'Nie udało się potwierdzić adresu.')} />}
      <button type="button" disabled={!token || verify.isPending} onClick={() => verify.mutate()} className={buttonClass}>
        Potwierdź
      </button>
    </Card>
  )
}
