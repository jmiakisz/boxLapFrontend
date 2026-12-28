import { Link, useLocation } from 'react-router-dom'
import { useMe } from '../hooks/useMe'
import { useAuthStore } from '../store/authStore'
import { tr } from '../i18n'

/** Konto + wylogowanie, albo link do logowania z powrotem na bieżącą stronę. */
export default function AccountMenu() {
  const nick = useAuthStore((s) => s.nickname)
  const logout = useAuthStore((s) => s.logout)
  const me = useMe()
  const { pathname } = useLocation()

  if (!nick) {
    return (
      <Link to="/login" state={{ from: pathname }}
        className="text-sm text-gray-300 hover:text-white transition-colors">
        {tr('Zaloguj się')}
      </Link>
    )
  }
  return (
    <div className="flex items-center gap-4 text-sm min-w-0">
      {me?.admin && (
        <Link to="/admin" className="text-gray-300 hover:text-white transition-colors">Admin</Link>
      )}
      <Link to="/account" title={tr('Moje czasy i konto')}
        className="text-gray-300 hover:text-white transition-colors truncate max-w-32">
        {nick}
      </Link>
      <button type="button" onClick={logout}
        className="text-gray-500 hover:text-white transition-colors cursor-pointer">
        {tr('Wyloguj')}
      </button>
    </div>
  )
}
