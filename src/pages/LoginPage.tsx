import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { login, register } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import { errorMessage } from '../utils/errors'
import { tr } from '../i18n'

type Mode = 'login' | 'register'

export default function LoginPage() {
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/tracks'
  const setAuth = useAuthStore((s) => s.login)
  const token = useAuthStore((s) => s.token)

  const [mode, setMode] = useState<Mode>('login')
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const switchMode = (m: Mode) => {
    setMode(m)
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = mode === 'login'
        ? await login(email, password)
        : await register(nickname, email, password)
      setAuth(data)
      navigate(from, { replace: true })
    } catch (err: unknown) {
      setError(errorMessage(err, mode === 'login' ? tr('Nie udało się zalogować.') : tr('Nie udało się zarejestrować.')))
    } finally {
      setLoading(false)
    }
  }

  if (token) return <Navigate to={from} replace />

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <img src="/logo.svg" alt="" className="w-20 h-20 mx-auto mb-2" />
          <h1 className="text-3xl font-bold text-white tracking-tight">LapBox</h1>
        </div>

        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-8">
          {/* Tabs */}
          <div className="flex rounded-lg bg-gray-800 p-1 mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {tr('Logowanie')}
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {tr('Rejestracja')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">{tr('Nick')}</label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-gray-800 border border-gray-700 text-white text-sm
                             focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent
                             placeholder:text-gray-500"
                  placeholder={tr('np. FastJan')}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-800 border border-gray-700 text-white text-sm
                           focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent
                           placeholder:text-gray-500"
                placeholder={tr('jan@example.com')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">{tr('Hasło')}</label>
              <input
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-gray-800 border border-gray-700 text-white text-sm
                           focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent
                           placeholder:text-gray-500"
                placeholder="••••••••"
              />
              {mode === 'register' && (
                <p className="text-xs text-gray-600 mt-1">{tr('minimum 6 znaków')}</p>
              )}
              {mode === 'login' && (
                <p className="mt-1.5 text-right">
                  <Link to="/forgot" className="text-xs text-gray-500 hover:text-white transition-colors">
                    {tr('Nie pamiętasz hasła?')}
                  </Link>
                </p>
              )}
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-950 rounded-lg px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-900
                         text-white text-sm font-semibold py-2.5 rounded-lg
                         transition-colors duration-150 cursor-pointer"
            >
              {loading
                ? mode === 'login' ? tr('Logowanie…') : tr('Rejestracja…')
                : mode === 'login' ? tr('Zaloguj się') : tr('Zarejestruj się')
              }
            </button>
          </form>
        </div>

        {mode === 'register' && (
          <p className="text-center mt-4 text-xs text-gray-400">
            {tr('Jak przetwarzamy dane:')}{' '}<Link to="/privacy" className="underline">{tr('polityka prywatności')}</Link>
          </p>
        )}

        <p className="text-center mt-6">
          <Link to="/tracks" className="text-sm text-gray-500 hover:text-white transition-colors">
            {tr('Zobacz rekordy bez logowania')}
          </Link>
        </p>
      </div>
    </div>
  )
}
