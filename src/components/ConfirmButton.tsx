import { useState } from 'react'
import { tr } from '../i18n'

interface Props {
  label: string
  question: string
  onConfirm: () => void
  disabled?: boolean
}

/** Kasowanie w dwóch krokach, bez okienka przeglądarki. */
export default function ConfirmButton({ label, question, onConfirm, disabled }: Props) {
  const [asking, setAsking] = useState(false)

  if (!asking) {
    return (
      <button type="button" disabled={disabled} onClick={() => setAsking(true)}
        className="text-xs text-gray-400 hover:text-red-400 disabled:opacity-50 transition-colors cursor-pointer">
        {label}
      </button>
    )
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs">
      <span className="text-gray-300">{question}</span>
      <button type="button" autoFocus onClick={() => { setAsking(false); onConfirm() }}
        className="text-red-400 hover:text-red-300 font-semibold cursor-pointer">
        {tr('Tak')}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="text-gray-400 hover:text-white cursor-pointer">
        {tr('Nie')}
      </button>
    </span>
  )
}
