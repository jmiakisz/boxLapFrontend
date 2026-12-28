import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { placeOrder } from '../api/shop'
import ShopLayout from '../components/ShopLayout'
import { cardClass, inputClass, primaryButton, sectionTitle } from '../components/ui'
import { useMe } from '../hooks/useMe'
import { useShop } from '../hooks/useShop'
import { MAX_QUANTITY, useCart } from '../store/cartStore'
import type { Shop } from '../types'
import { errorMessage } from '../utils/errors'
import { formatPrice } from '../utils/money'

export default function CartPage() {
  const { data: shop, isLoading } = useShop()
  const items = useCart((s) => s.items)
  const setQuantity = useCart((s) => s.setQuantity)

  if (isLoading) return <ShopLayout title="Koszyk"><p className="text-gray-400">Ładowanie…</p></ShopLayout>
  if (!shop) return <ShopLayout title="Koszyk"><p className="text-red-400">Nie udało się wczytać sklepu. Odśwież stronę.</p></ShopLayout>

  // Produkt wycofany ze sprzedaży znika z koszyka
  const lines = shop.products.filter((p) => items[p.id]).map((product) => ({ product, quantity: items[product.id] }))
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)

  return (
    <ShopLayout title="Koszyk">
      <h1 className="text-2xl font-bold mb-6">Koszyk</h1>
      {lines.length === 0 ? (
        <p className="text-gray-300">Koszyk jest pusty. <Link to="/" className="underline">Zobacz produkty</Link></p>
      ) : (
        <div className="space-y-8">
          <ul className="bg-gray-900 border border-gray-800 rounded-xl divide-y divide-gray-800">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Link to={`/product/${product.slug}`} className="font-medium hover:text-red-400">{product.name}</Link>
                  {quantity > product.stock && (
                    <p className="text-xs text-red-400 mt-1">Dostępne sztuki: {Math.max(0, product.stock)}</p>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <select aria-label={`Ilość: ${product.name}`} value={quantity}
                    onChange={(e) => setQuantity(product.id, Number(e.target.value))}
                    className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-sm">
                    {Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
                  </select>
                  <span className="w-28 text-right font-semibold">{formatPrice(product.price * quantity)}</span>
                  <button type="button" onClick={() => setQuantity(product.id, 0)}
                    className="text-xs text-gray-400 hover:text-red-400 cursor-pointer">Usuń</button>
                </div>
              </li>
            ))}
          </ul>
          {shop.open
            ? <Checkout shop={shop} subtotal={subtotal}
                items={lines.map((l) => ({ productId: l.product.id, quantity: l.quantity }))} />
            : <p className="text-gray-300">Sprzedaż ruszy wkrótce.</p>}
        </div>
      )}
    </ShopLayout>
  )
}

const EMPTY = {
  name: '', email: '', phone: '', street: '', postcode: '', city: '', locker: '', companyName: '', nip: '', note: '',
}
type Form = typeof EMPTY

function Checkout({ shop, subtotal, items }: {
  shop: Shop; subtotal: number; items: { productId: string; quantity: number }[]
}) {
  const me = useMe()
  const qc = useQueryClient()
  const ordered = useCart((s) => s.ordered)
  const [form, setForm] = useState(EMPTY)
  const [shipping, setShipping] = useState<'courier' | 'locker'>(shop.lockerPrice !== null ? 'locker' : 'courier')
  const [invoice, setInvoice] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const shippingPrice = (shipping === 'locker' ? shop.lockerPrice : shop.courierPrice) ?? 0
  const total = subtotal + shippingPrice

  const order = useMutation({
    mutationFn: () => placeOrder({
      ...form,
      ...(invoice ? {} : { companyName: '', nip: '' }),
      items, shipping, expectedTotal: total, acceptTerms: accepted,
    }),
    onSuccess: ({ number, paymentUrl }) => {
      ordered(number)
      window.location.assign(paymentUrl)
    },
    // Cena albo stan mogły się zmienić — pokaż aktualne
    onError: () => qc.invalidateQueries({ queryKey: ['shop'] }),
  })

  if (shop.testMode && !me?.admin) {
    return <p className="text-gray-300">Płatności są w trakcie uruchamiania. Zajrzyj wkrótce.</p>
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
  const methods = ([['locker', 'Paczkomat InPost', shop.lockerPrice], ['courier', 'Kurier', shop.courierPrice]] as const)
    .filter(([, , price]) => price !== null)

  return (
    <form onSubmit={submit} className="grid md:grid-cols-[1fr_18rem] gap-8 items-start">
      <div className="space-y-6">
        <fieldset className={`${cardClass} space-y-3`}>
          <legend className="sr-only">Dostawa</legend>
          <h2 className={sectionTitle}>Dostawa w Polsce</h2>
          {methods.map(([key, label, price]) => (
            <label key={key} className="flex items-center gap-3 text-sm cursor-pointer">
              <input type="radio" name="shipping" checked={shipping === key} onChange={() => setShipping(key)}
                className="w-4 h-4 accent-red-600" />
              <span className="flex-1">{label}</span>
              <span>{price ? formatPrice(price) : 'bezpłatnie'}</span>
            </label>
          ))}
          {shipping === 'locker' ? (
            <div className="pt-2 space-y-1.5">
              {field('locker', 'Kod Paczkomatu', { placeholder: 'np. WAW01A', maxLength: 15 })}
              <a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noreferrer" className="text-xs text-gray-400 underline">
                Znajdź kod na mapie InPost
              </a>
            </div>
          ) : (
            <div className="pt-2 space-y-4">
              {field('street', 'Ulica i numer', { autoComplete: 'street-address', maxLength: 150 })}
              <div className="grid grid-cols-[7rem_1fr] gap-4">
                {field('postcode', 'Kod', { autoComplete: 'postal-code', pattern: '\\d{2}-\\d{3}', placeholder: '00-000', title: '00-000' })}
                {field('city', 'Miasto', { autoComplete: 'address-level2', maxLength: 100 })}
              </div>
            </div>
          )}
        </fieldset>
        <div className={`${cardClass} space-y-4`}>
          <h2 className={sectionTitle}>Twoje dane</h2>
          {field('name', 'Imię i nazwisko', { autoComplete: 'name', maxLength: 100 })}
          <div className="grid sm:grid-cols-2 gap-4">
            {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 200 })}
            {field('phone', 'Telefon', { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
          </div>
          <label className="flex items-center gap-3 text-sm cursor-pointer">
            <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} className="w-4 h-4 accent-red-600" />
            Faktura na firmę
          </label>
          {invoice && (
            <div className="grid sm:grid-cols-2 gap-4">
              {field('companyName', 'Nazwa firmy', { maxLength: 200 })}
              {field('nip', 'NIP', { maxLength: 20 })}
            </div>
          )}
          {field('note', 'Uwagi (opcjonalnie)', { required: false, maxLength: 500 })}
        </div>
      </div>

      <aside className={`${cardClass} space-y-4 md:sticky md:top-6`}>
        <h2 className={sectionTitle}>Podsumowanie</h2>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between"><dt className="text-gray-300">Produkty</dt><dd>{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-300">Dostawa</dt><dd>{formatPrice(shippingPrice)}</dd></div>
          <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-800">
            <dt>Razem</dt><dd>{formatPrice(total)}</dd>
          </div>
        </dl>
        {shop.testMode && <p className="text-sm text-yellow-400">⚠ Tryb testowy: płatność nie jest prawdziwa.</p>}
        <label className="flex items-start gap-3 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)}
            className="w-4 h-4 mt-0.5 shrink-0 accent-red-600" />
          <span>Akceptuję <Link to="/terms" target="_blank" className="underline">regulamin sklepu</Link></span>
        </label>
        <p className="text-xs text-gray-400">
          Jak przetwarzamy dane: <Link to="/privacy" target="_blank" className="underline">polityka prywatności</Link>
        </p>
        {order.isError && <p className="text-sm text-red-400">{errorMessage(order.error, 'Nie udało się złożyć zamówienia.')}</p>}
        <button type="submit" disabled={order.isPending || order.isSuccess} className={`${primaryButton} w-full`}>
          {order.isPending || order.isSuccess ? 'Przechodzę do płatności…' : 'Zamawiam z obowiązkiem zapłaty'}
        </button>
      </aside>
    </form>
  )
}
