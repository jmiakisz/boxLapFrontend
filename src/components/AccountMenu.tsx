import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

/** Nick + wylogowanie, albo link do logowania z powrotem na bieżącą stronę. */
export default function AccountMenu() {
  const nick = useAuthStore((s) => s.nickname)
  const logout = useAuthStore((s) => s.logout)
  const { pathname } = useLocation()

  if (!nick) {
    return (
      <Link to="/login" state={{ from: pathname }}
        className="text-sm text-gray-300 hover:text-white transition-colors">
        Zaloguj się
      </Link>
    )
  }
  return (
    <div className="flex items-center gap-3 text-sm min-w-0">
      <span className="text-gray-400 truncate max-w-32">{nick}</span>
      <button type="button" onClick={logout}
        className="text-gray-500 hover:text-white transition-colors cursor-pointer">
        Wyloguj
      </button>
    </div>
  )
}
