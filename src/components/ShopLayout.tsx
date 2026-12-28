import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import SiteHeader from './SiteHeader'
import { tr } from '../i18n'

export default function ShopLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <title>{`${title} | LapBox`}</title>
      <SiteHeader />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">{children}</main>
    </div>
  )
}

/** Sklep włączony tylko dla zalogowanych (przełącznik w panelu admina). */
export function ShopLocked() {
  const { pathname } = useLocation()
  return (
    <ShopLayout title={tr('Sklep')}>
      <p className="text-gray-300">
        {tr('Sklep jest na razie dostępny po zalogowaniu.')}{' '}
        <Link to="/login" state={{ from: pathname }} className="underline">{tr('Zaloguj się')}</Link>
      </p>
    </ShopLayout>
  )
}
