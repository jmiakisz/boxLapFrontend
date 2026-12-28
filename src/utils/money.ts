/** Grosze → "1 499,00 zł" */
export const formatPrice = (grosze: number) =>
  (grosze / 100).toLocaleString('pl-PL', { style: 'currency', currency: 'PLN' })

/** "499,90" → 49990; null, gdy to nie jest kwota */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/\s|zł/g, '').replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null
}
