import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { changePassword, deleteAccount, resendVerification, setInviteMails } from '../api/auth'
import { deleteLap, getMyLaps } from '../api/lapRecords'
import { getTracks } from '../api/tracks'
import ConfirmButton from '../components/ConfirmButton'
import Page from '../components/Page'
import { cardClass, inputClass, primaryButton, sectionTitle } from '../components/ui'
import { useMe } from '../hooks/useMe'
import { useAuthStore } from '../store/authStore'
import { errorMessage } from '../utils/errors'
import { formatDate, formatLapTime } from '../utils/time'
import { tr } from '../i18n'

export default function AccountPage() {
  return (
    <Page title={tr('Moje konto')}>
      <EmailStatus />
      <MyLaps />
      <InviteMails />
      <PasswordForm />
      <DeleteAccount />
    </Page>
  )
}

function EmailStatus() {
  const me = useMe()
  const resend = useMutation({ mutationFn: resendVerification })
  if (!me) return null
  return (
    <section className={`${cardClass} text-sm space-y-2`}>
      <p><span className="text-gray-400">Email:</span> {me.email}</p>
      {me.emailVerified ? (
        <p className="text-green-400">{tr('✓ Adres potwierdzony')}</p>
      ) : resend.isSuccess ? (
        <p className="text-gray-300">{tr('Wysłaliśmy link. Działa 7 dni, zajrzyj też do spamu.')}</p>
      ) : (
        <p className="text-gray-300">
          {tr('Adres nie jest potwierdzony, więc nie wysyłamy na niego zaproszeń.')}{' '}
          <button type="button" disabled={resend.isPending} onClick={() => resend.mutate()}
            className="text-red-400 hover:text-red-300 cursor-pointer">
            {tr('Wyślij link')}
          </button>
        </p>
      )}
      {resend.isError && <p className="text-red-400">{errorMessage(resend.error, tr('Nie udało się wysłać linku.'))}</p>}
    </section>
  )
}

function MyLaps() {
  const qc = useQueryClient()
  const { data: laps = [], isLoading, isError } = useQuery({ queryKey: ['my-laps'], queryFn: getMyLaps })
  const { data: tracks = [] } = useQuery({ queryKey: ['tracks'], queryFn: getTracks })
  const remove = useMutation({
    mutationFn: deleteLap,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-laps'] })
      qc.invalidateQueries({ queryKey: ['lap-records'] })
    },
  })
  const trackName = (id: string) => tracks.find((t) => t.id === id)?.name ?? tr('usunięty tor')

  return (
    <section className="space-y-4">
      <h2 className={sectionTitle}>{tr('Moje czasy')}</h2>
      {isLoading && <p className="text-gray-400 text-sm">{tr('Ładowanie…')}</p>}
      {isError && <p className="text-red-400 text-sm">{tr('Błąd ładowania czasów.')}</p>}
      {remove.isError && <p className="text-red-400 text-sm">{errorMessage(remove.error, tr('Nie udało się usunąć czasu.'))}</p>}
      {!isLoading && !isError && laps.length === 0 && (
        <p className="text-gray-400 text-sm">{tr('Nie masz jeszcze czasów. Najlepsze okrążenie wyśle appka po sesji.')}</p>
      )}
      {laps.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-400">
              <tr>
                <th className="text-left px-4 py-3">{tr('Tor')}</th>
                <th className="text-left px-4 py-3">{tr('Pojazd')}</th>
                <th className="text-right px-4 py-3">{tr('Data')}</th>
                <th className="text-right px-4 py-3">{tr('Czas')}</th>
                <th className="px-4 py-3" aria-label={tr('Akcje')} />
              </tr>
            </thead>
            <tbody>
              {laps.map((lap) => (
                <tr key={lap.id} className="border-t border-gray-800">
                  <td className="px-4 py-3">{trackName(lap.trackId)}</td>
                  <td className="px-4 py-3 text-gray-400">{lap.vehicle?.brand} {lap.vehicle?.model}</td>
                  <td className="px-4 py-3 text-right text-gray-400">{formatDate(lap.recordedAt)}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    <Link to={`/laps/${lap.id}`} className="text-red-400 hover:text-red-300 underline underline-offset-4">
                      {formatLapTime(lap.lapDurationMs)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ConfirmButton label={tr('Usuń')} question={tr('Usunąć ten czas?')} disabled={remove.isPending}
                      onConfirm={() => remove.mutate(lap.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function InviteMails() {
  const me = useMe()
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: setInviteMails,
    onSettled: () => qc.invalidateQueries({ queryKey: ['me'] }),
  })
  if (!me) return null
  return (
    <section className={`${cardClass} text-sm`}>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="w-4 h-4 accent-red-600" disabled={save.isPending}
          checked={save.isPending ? save.variables : me.inviteMails} onChange={(e) => save.mutate(e.target.checked)} />
        {tr('Wysyłaj mi mailem zaproszenia na eventy')}
      </label>
      {save.isError && <p className="text-red-400 mt-2">{errorMessage(save.error, tr('Nie udało się zapisać.'))}</p>}
    </section>
  )
}

function PasswordForm() {
  const setAuth = useAuthStore((s) => s.login)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const save = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: (auth) => {
      setAuth(auth)
      setCurrent('')
      setNext('')
      setRepeat('')
    },
  })
  const mismatch = repeat !== '' && next !== repeat
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (next === repeat) save.mutate()
  }
  return (
    <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      <h2 className={sectionTitle}>{tr('Zmiana hasła')}</h2>
      <div className="grid sm:grid-cols-3 gap-3">
        <input type="password" required autoComplete="current-password" aria-label={tr('Obecne hasło')}
          placeholder={tr('Obecne hasło')} value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
        <input type="password" required minLength={6} maxLength={200} autoComplete="new-password" aria-label={tr('Nowe hasło')}
          placeholder={tr('Nowe hasło')} value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
        <input type="password" required autoComplete="new-password" aria-label={tr('Powtórz nowe hasło')}
          placeholder={tr('Powtórz nowe hasło')} value={repeat} onChange={(e) => setRepeat(e.target.value)} className={inputClass} />
      </div>
      {mismatch && <p className="text-sm text-red-400">{tr('Hasła nie są identyczne.')}</p>}
      {save.isError && <p className="text-sm text-red-400">{errorMessage(save.error, tr('Nie udało się zmienić hasła.'))}</p>}
      {save.isSuccess && (
        <p className="text-sm text-green-400">{tr('✓ Hasło zmienione. W appce trzeba zalogować się ponownie.')}</p>
      )}
      <button type="submit" disabled={save.isPending || mismatch} className={primaryButton}>{tr('Zmień hasło')}</button>
    </form>
  )
}

function DeleteAccount() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const remove = useMutation({
    mutationFn: () => deleteAccount(password),
    onSuccess: () => {
      navigate('/tracks', { replace: true })
      logout()
    },
  })
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-gray-400 hover:text-red-400 cursor-pointer">
        {tr('Usuń konto')}
      </button>
    )
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); remove.mutate() }} className={`${cardClass} space-y-4`}>
      <h2 className={sectionTitle}>{tr('Usunięcie konta')}</h2>
      <p className="text-sm text-gray-300">
        {tr('Znikną konto i wszystkie Twoje czasy. Tory i eventy, które powstały na tym koncie, zostaną bez Twojego nicku. Tego nie da się cofnąć.')}
      </p>
      <input type="password" required autoComplete="current-password" aria-label={tr('Hasło')} placeholder={tr('Hasło')}
        value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      {remove.isError && <p className="text-sm text-red-400">{errorMessage(remove.error, tr('Nie udało się usunąć konta.'))}</p>}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={remove.isPending} className={primaryButton}>{tr('Usuń konto na zawsze')}</button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-gray-400 hover:text-white cursor-pointer">
          {tr('Anuluj')}
        </button>
      </div>
    </form>
  )
}
