import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import AccountMenu from './AccountMenu'
import { tr } from '../i18n'

interface Props {
  title: string
  back?: { to: string; label: string }
  children: ReactNode
}

export default function Page({ title, back = { to: '/tracks', label: tr('Tory') }, children }: Props) {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <Link to={back.to} className="text-sm text-gray-400 hover:text-white transition-colors shrink-0">
            ← {back.label}
          </Link>
          <h1 className="font-bold text-lg truncate">{title}</h1>
        </div>
        <AccountMenu />
      </header>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">{children}</main>
    </div>
  )
}
