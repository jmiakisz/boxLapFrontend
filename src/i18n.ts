import { en } from './en'
import { usePrefs } from './store/prefsStore'

export type Text = keyof typeof en

/**
 * Tekst w języku strony. Kluczem jest polski tekst, a brak tłumaczenia w en.ts
 * zatrzymuje kompilację. Zmiana języka rysuje całą stronę od nowa (App.tsx),
 * więc wywołuj to podczas rysowania, nie w stałych.
 */
export function tr(text: Text, vars: Record<string, string | number> = {}): string {
  const s: string = usePrefs.getState().lang === 'en' ? en[text] : text
  return s.replace(/\{(\w+)\}/g, (whole, name) => String(vars[name] ?? whole))
}

export const locale = () => (usePrefs.getState().lang === 'en' ? 'en-GB' : 'pl-PL')
