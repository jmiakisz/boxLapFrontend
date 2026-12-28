import { Link } from 'react-router-dom'
import { useShop } from '../hooks/useShop'
import { usePrefs, type Lang } from '../store/prefsStore'
import type { Currency } from '../types'
import { tr } from '../i18n'

const select = 'bg-gray-900 border border-gray-700 rounded-lg px-2 py-1 text-sm text-gray-200'

export default function Footer() {
  const { lang, currency, setLang, setCurrency } = usePrefs()
  const { data: shop } = useShop()
  return (
    <footer className="bg-gray-950 border-t border-gray-800 px-6 py-5 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-400">
      {shop && !shop.locked && <Link to="/terms" className="hover:text-white transition-colors">{tr('Regulamin sklepu')}</Link>}
      <Link to="/privacy" className="hover:text-white transition-colors">{tr('Polityka prywatności')}</Link>
      <Link to="/contact" className="hover:text-white transition-colors">{tr('Kontakt')}</Link>
      <select aria-label={tr('Język')} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className={select}>
        <option value="pl">Polski</option>
        <option value="en">English</option>
      </select>
      {shop?.shippingPrices.eur && (
        <select aria-label={tr('Waluta')} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={select}>
          <option value="pln">PLN</option>
          <option value="eur">EUR</option>
        </select>
      )}
    </footer>
  )
}
