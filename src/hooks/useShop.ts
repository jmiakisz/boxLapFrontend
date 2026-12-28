import { useQuery } from '@tanstack/react-query'
import { getShop } from '../api/shop'
import { usePrefs } from '../store/prefsStore'
import type { Currency, Product } from '../types'

export const useShop = () => useQuery({ queryKey: ['shop'], queryFn: getShop })

/** Waluta wybrana przez klienta, o ile sklep w niej sprzedaje. */
export function useCurrency(): Currency {
  const chosen = usePrefs((s) => s.currency)
  const { data: shop } = useShop()
  return chosen === 'eur' && shop?.shippingPrices.eur ? 'eur' : 'pln'
}

export const priceOf = (p: Product, currency: Currency) => (currency === 'eur' && p.priceEur ? p.priceEur : p.price)

/** Opis produktu w języku strony; brakujące angielskie teksty zastępują polskie. */
export function localized(p: Product) {
  const en = usePrefs.getState().lang === 'en'
  return {
    tagline: (en && p.taglineEn) || p.tagline,
    description: (en && p.descriptionEn) || p.description,
    features: en && p.featuresEn.length > 0 ? p.featuresEn : p.features,
  }
}
