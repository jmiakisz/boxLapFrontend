import { Link, NavLink } from 'react-router-dom'
import { useCartCount } from '../store/cartStore'
import AccountMenu from './AccountMenu'

const nav = ({ isActive }: { isActive: boolean }) =>
  `text-sm transition-colors ${isActive ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`

/** Wspólny nagłówek sklepu i społeczności. */
export default function SiteHeader() {
  const count = useCartCount()
  return (
    <header className="border-b border-gray-800 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
      <Link to="/" className="flex items-center gap-2">
        <img src="/favicon.svg" alt="" className="w-8 h-8" />
        <span className="font-bold text-lg">LapBox</span>
      </Link>
      <nav className="flex items-center gap-5 order-last sm:order-none w-full sm:w-auto">
        <NavLink to="/" end className={nav}>Sklep</NavLink>
        <NavLink to="/tracks" className={nav}>Rekordy torów</NavLink>
        <NavLink to="/events" className={nav}>Eventy</NavLink>
      </nav>
      <div className="flex items-center gap-5 sm:ml-auto">
        <NavLink to="/cart" className={nav}>Koszyk{count > 0 && ` (${count})`}</NavLink>
        <AccountMenu />
      </div>
    </header>
  )
}
