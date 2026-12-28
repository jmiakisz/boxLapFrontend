import { Link, NavLink } from 'react-router-dom'
import { useCartCount } from '../store/cartStore'
import { useShop } from '../hooks/useShop'
import AccountMenu from './AccountMenu'
import { tr } from '../i18n'

const nav = ({ isActive }: { isActive: boolean }) =>
  `text-sm transition-colors ${isActive ? 'text-white font-semibold' : 'text-gray-300 hover:text-white'}`

/** Wspólny nagłówek sklepu i społeczności. */
export default function SiteHeader() {
  const count = useCartCount()
  const { data: shop } = useShop()
  const shopVisible = !!shop && !shop.locked
  return (
    <header className="border-b border-gray-800 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
      <Link to="/" className="flex items-center gap-2">
        <img src="/logo.svg" alt="" className="w-8 h-8" />
        <span className="font-bold text-lg">LapBox</span>
      </Link>
      <nav className="flex items-center gap-5 order-last sm:order-none w-full sm:w-auto">
        {shopVisible && <NavLink to="/" end className={nav}>{tr('Sklep')}</NavLink>}
        <NavLink to="/tracks" className={nav}>{tr('Rekordy torów')}</NavLink>
        <NavLink to="/events" className={nav}>{tr('Eventy')}</NavLink>
      </nav>
      <div className="flex items-center gap-5 sm:ml-auto">
        {shopVisible && <NavLink to="/cart" className={nav}>{tr('Koszyk')}{count > 0 && ` (${count})`}</NavLink>}
        <AccountMenu />
      </div>
    </header>
  )
}
