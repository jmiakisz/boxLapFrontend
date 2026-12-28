import { locale } from '../i18n'
import type { Currency } from '../types'

/** Grosze albo centy → "1 499,00 zł", "€119.00" */
export const formatPrice = (amount: number, currency: Currency = 'pln') =>
  (amount / 100).toLocaleString(locale(), { style: 'currency', currency: currency.toUpperCase() })

/** "499,90" → 49990; null, gdy to nie jest kwota */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/\s|zł|€/g, '').replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null
}
