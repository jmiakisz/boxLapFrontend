import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Currency } from '../types'

export type Lang = 'pl' | 'en'

interface Prefs {
  lang: Lang
  currency: Currency
  setLang: (lang: Lang) => void
  setCurrency: (currency: Currency) => void
}

const polish = navigator.language.toLowerCase().startsWith('pl')

/** Pierwsza wizyta: język z przeglądarki, dla Polski złotówki. */
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      lang: polish ? 'pl' : 'en',
      currency: polish ? 'pln' : 'eur',
      setLang: (lang) => set({ lang }),
      setCurrency: (currency) => set({ currency }),
    }),
    { name: 'lapbox-prefs' }
  )
)
