import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { placeOrder } from '../api/shop'
import ShopLayout, { ShopLocked } from '../components/ShopLayout'
import { cardClass, inputClass, primaryButton, sectionTitle } from '../components/ui'
import { useMe } from '../hooks/useMe'
import { priceOf, useCurrency, useShop } from '../hooks/useShop'
import { MAX_QUANTITY, useCart } from '../store/cartStore'
import type { Text } from '../i18n'
import type { Currency, ShippingMethod, Shop } from '../types'
import { euCountries } from '../utils/countries'
import { errorMessage } from '../utils/errors'
import { formatPrice } from '../utils/money'
import { tr } from '../i18n'

export default function CartPage() {
  const { data: shop, isLoading } = useShop()
  const items = useCart((s) => s.items)
  const setQuantity = useCart((s) => s.setQuantity)
  const currency = useCurrency()

  if (isLoading) return <ShopLayout title={tr('Koszyk')}><p className="text-gray-400">{tr('Ładowanie…')}</p></ShopLayout>
  if (!shop) return <ShopLayout title={tr('Koszyk')}><p className="text-red-400">{tr('Nie udało się wczytać sklepu. Odśwież stronę.')}</p></ShopLayout>

  if (shop.locked) return <ShopLocked />

  // Produkt wycofany ze sprzedaży znika z koszyka
  const lines = shop.products.filter((p) => items[p.id]).map((product) => ({ product, quantity: items[product.id] }))
  const subtotal = lines.reduce((sum, l) => sum + priceOf(l.product, currency) * l.quantity, 0)

  return (
    <ShopLayout title={tr('Koszyk')}>
      <h1 className="text-2xl font-bold mb-6">{tr('Koszyk')}</h1>
      {lines.length === 0 ? (
        <p className="text-gray-300">{tr('Koszyk jest pusty.')}{' '}<Link to="/" className="underline">{tr('Zobacz produkty')}</Link></p>
      ) : (
        <div className="space-y-8">
          <ul className="bg-gray-900 border border-gray-800 rounded-xl divide-y divide-gray-800">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Link to={`/product/${product.slug}`} className="font-medium hover:text-red-400">{product.name}</Link>
                  {quantity > product.stock && (
                    <p className="text-xs text-red-400 mt-1">{tr('Dostępne sztuki:')}{' '}{Math.max(0, product.stock)}</p>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <select aria-label={tr('Ilość: {name}', { name: product.name })} value={quantity}
                    onChange={(e) => setQuantity(product.id, Number(e.target.value))}
                    className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-sm">
                    {Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
                  </select>
                  <span className="w-28 text-right font-semibold">{formatPrice(priceOf(product, currency) * quantity, currency)}</span>
                  <button type="button" onClick={() => setQuantity(product.id, 0)}
                    className="text-xs text-gray-400 hover:text-red-400 cursor-pointer">{tr('Usuń')}</button>
                </div>
              </li>
            ))}
          </ul>
          {shop.open
            ? <Checkout key={currency} shop={shop} currency={currency} subtotal={subtotal}
                items={lines.map((l) => ({ productId: l.product.id, quantity: l.quantity }))} />
            : <p className="text-gray-300">{tr('Sprzedaż ruszy wkrótce.')}</p>}
        </div>
      )}
    </ShopLayout>
  )
}

const EMPTY = {
  name: '', email: '', phone: '', street: '', postcode: '', city: '', country: '', locker: '', companyName: '', nip: '', note: '',
}
type Form = typeof EMPTY

const METHODS: [ShippingMethod, Text][] = [
  ['locker', 'Paczkomat InPost'], ['courier', 'Kurier'], ['eu', 'Kurier do innego kraju UE'],
]

function Checkout({ shop, currency, subtotal, items }: {
  shop: Shop; currency: Currency; subtotal: number; items: { productId: string; quantity: number }[]
}) {
  const me = useMe()
  const qc = useQueryClient()
  const ordered = useCart((s) => s.ordered)
  const [form, setForm] = useState(EMPTY)
  const prices = shop.shippingPrices[currency] ?? {}
  const methods = METHODS.filter(([key]) => prices[key] !== undefined)
  const [shipping, setShipping] = useState<ShippingMethod>(methods[0]?.[0] ?? 'courier')
  const [invoice, setInvoice] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const shippingPrice = prices[shipping] ?? 0
  const total = subtotal + shippingPrice

  const order = useMutation({
    mutationFn: () => placeOrder({
      ...form,
      ...(invoice ? {} : { companyName: '', nip: '' }),
      items, currency, shipping, expectedTotal: total, acceptTerms: accepted,
    }),
    onSuccess: ({ number, paymentUrl }) => {
      ordered(number)
      window.location.assign(paymentUrl)
    },
    // Cena albo stan mogły się zmienić — pokaż aktualne
    onError: () => qc.invalidateQueries({ queryKey: ['shop'] }),
  })

  if (shop.testMode && !me?.admin) {
    return <p className="text-gray-300">{tr('Płatności są w trakcie uruchamiania. Zajrzyj wkrótce.')}</p>
  }

  const field = (key: keyof Form, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm text-gray-300 space-y-1.5">
      <span>{label}</span>
      <input required value={form[key]} className={inputClass} {...props}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
    </label>
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    order.mutate()
  }

  return (
    <form onSubmit={submit} className="grid md:grid-cols-[1fr_18rem] gap-8 items-start">
      <div className="space-y-6">
        <fieldset className={`${cardClass} space-y-3`}>
          <legend className="sr-only">{tr('Dostawa')}</legend>
          <h2 className={sectionTitle}>{tr('Dostawa')}</h2>
          {methods.map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm cursor-pointer">
              <input type="radio" name="shipping" checked={shipping === key} onChange={() => setShipping(key)}
                className="w-4 h-4 accent-red-600" />
              <span className="flex-1">{tr(label)}</span>
              <span>{prices[key] ? formatPrice(prices[key], currency) : tr('bezpłatnie')}</span>
            </label>
          ))}
          {shipping === 'locker' ? (
            <div className="pt-2 space-y-1.5">
              {field('locker', tr('Kod Paczkomatu'), { placeholder: 'WAW01A', maxLength: 15 })}
              <a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noreferrer" className="text-xs text-gray-400 underline">
                {tr('Znajdź kod na mapie InPost')}
              </a>
            </div>
          ) : (
            <div className="pt-2 space-y-4">
              {field('street', tr('Ulica i numer'), { autoComplete: 'street-address', maxLength: 150 })}
              <div className="grid grid-cols-[7rem_1fr] gap-4">
                {field('postcode', tr('Kod'), shipping === 'eu'
                  ? { autoComplete: 'postal-code', maxLength: 10 }
                  : { autoComplete: 'postal-code', pattern: '\\d{2}-\\d{3}', placeholder: '00-000', title: '00-000' })}
                {field('city', tr('Miasto'), { autoComplete: 'address-level2', maxLength: 100 })}
              </div>
              {shipping === 'eu' && (
                <label className="block text-sm text-gray-300 space-y-1.5">
                  <span>{tr('Kraj')}</span>
                  <select required autoComplete="country" value={form.country} className={inputClass}
                    onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}>
                    <option value="">{tr('Wybierz kraj')}</option>
                    {euCountries().map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}
        </fieldset>
        <div className={`${cardClass} space-y-4`}>
          <h2 className={sectionTitle}>{tr('Twoje dane')}</h2>
          {field('name', tr('Imię i nazwisko'), { autoComplete: 'name', maxLength: 100 })}
          <div className="grid sm:grid-cols-2 gap-4">
            {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 200 })}
            {field('phone', tr('Telefon'), { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
          </div>
          <label className="flex items-center gap-3 text-sm cursor-pointer">
            <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} className="w-4 h-4 accent-red-600" />
            {tr('Faktura na firmę')}
          </label>
          {invoice && (
            <div className="grid sm:grid-cols-2 gap-4">
              {field('companyName', tr('Nazwa firmy'), { maxLength: 200 })}
              {field('nip', shipping === 'eu' ? tr('Numer VAT') : 'NIP', { maxLength: 20 })}
            </div>
          )}
          {field('note', tr('Uwagi (opcjonalnie)'), { required: false, maxLength: 500 })}
        </div>
      </div>

      <aside className={`${cardClass} space-y-4 md:sticky md:top-6`}>
        <h2 className={sectionTitle}>{tr('Podsumowanie')}</h2>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between"><dt className="text-gray-300">{tr('Produkty')}</dt><dd>{formatPrice(subtotal, currency)}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-300">{tr('Dostawa')}</dt><dd>{formatPrice(shippingPrice, currency)}</dd></div>
          <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-800">
            <dt>{tr('Razem')}</dt><dd>{formatPrice(total, currency)}</dd>
          </div>
        </dl>
        {shop.testMode && <p className="text-sm text-yellow-400">{tr('⚠ Tryb testowy: płatność nie jest prawdziwa.')}</p>}
        <label className="flex items-start gap-3 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)}
            className="w-4 h-4 mt-0.5 shrink-0 accent-red-600" />
          <span>{tr('Akceptuję')}{' '}<Link to="/terms" target="_blank" className="underline">{tr('regulamin sklepu')}</Link></span>
        </label>
        <p className="text-xs text-gray-400">
          {tr('Jak przetwarzamy dane:')}{' '}<Link to="/privacy" target="_blank" className="underline">{tr('polityka prywatności')}</Link>
        </p>
        {order.isError && <p className="text-sm text-red-400">{errorMessage(order.error, tr('Nie udało się złożyć zamówienia.'))}</p>}
        <button type="submit" disabled={order.isPending || order.isSuccess} className={`${primaryButton} w-full`}>
          {order.isPending || order.isSuccess ? tr('Przechodzę do płatności…') : tr('Zamawiam z obowiązkiem zapłaty')}
        </button>
      </aside>
    </form>
  )
}
