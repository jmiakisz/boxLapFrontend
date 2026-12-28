import type { ReactNode } from 'react'
import SiteHeader from './SiteHeader'

export default function ShopLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <title>{`${title} | LapBox`}</title>
      <SiteHeader />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">{children}</main>
    </div>
  )
}
