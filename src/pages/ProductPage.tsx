import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductImage from '../components/ProductImage'
import ShopLayout, { ShopLocked } from '../components/ShopLayout'
import { primaryButton } from '../components/ui'
import { localized, priceOf, useCurrency, useShop } from '../hooks/useShop'
import { MAX_QUANTITY, useCart } from '../store/cartStore'
import { formatPrice } from '../utils/money'
import { tr } from '../i18n'

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>()
  const { data: shop, isLoading, isError } = useShop()
  const currency = useCurrency()
  const { items, add } = useCart()
  const [picture, setPicture] = useState(0)
  const product = shop?.products.find((p) => p.slug === slug)

  if (isLoading) return <ShopLayout title={tr('Produkt')}><p className="text-gray-400">{tr('Ładowanie…')}</p></ShopLayout>
  if (shop?.locked) return <ShopLocked />
  if (!shop || !product) {
    return (
      <ShopLayout title={tr('Produkt')}>
        <p className="text-red-400">{isError ? tr('Nie udało się wczytać produktu. Odśwież stronę.') : tr('Nie ma takiego produktu.')}</p>
      </ShopLayout>
    )
  }
  const inCart = items[product.id] ?? 0
  const { tagline, features, description } = localized(product)
  const limit = Math.min(MAX_QUANTITY, product.stock)

  return (
    <ShopLayout title={product.name}>
      <div className="grid md:grid-cols-2 gap-10">
        <div className="space-y-3">
          <ProductImage id={product.images[picture]} alt={product.name} className="w-full aspect-[4/3] rounded-xl" />
          {product.images.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {product.images.map((id, i) => (
                <button key={id} type="button" onClick={() => setPicture(i)} aria-label={tr('Zdjęcie {n}', { n: i + 1 })}
                  aria-pressed={i === picture}
                  className={`rounded-lg overflow-hidden border-2 cursor-pointer ${i === picture ? 'border-red-600' : 'border-transparent'}`}>
                  <ProductImage id={id} alt="" className="w-16 h-16" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-5">
          <h1 className="text-3xl font-bold">{product.name}</h1>
          {tagline && <p className="text-gray-300">{tagline}</p>}
          <p className="text-2xl font-bold">
            {formatPrice(priceOf(product, currency), currency)} <span className="text-sm font-normal text-gray-400">{tr('brutto, plus dostawa')}</span>
          </p>
          {!shop.open ? (
            <p className="text-gray-300">{tr('Sprzedaż ruszy wkrótce.')}</p>
          ) : product.stock <= 0 ? (
            <p className="text-gray-300">{tr('Chwilowo niedostępny.')}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" disabled={inCart >= limit} onClick={() => add(product.id)} className={primaryButton}>
                {tr('Dodaj do koszyka')}
              </button>
              {inCart > 0 && <Link to="/cart" className="text-sm underline">{tr('W koszyku: {n}. Przejdź do koszyka', { n: inCart })}</Link>}
            </div>
          )}
          {shop.open && shop.dispatchDays && (
            <p className="text-sm text-gray-400">{tr('Wysyłka w ciągu {days} dni roboczych. 14 dni na zwrot.', { days: shop.dispatchDays })}</p>
          )}
          {features.length > 0 && (
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
              {features.map((f) => <li key={f}>{f}</li>)}
            </ul>
          )}
        </div>
      </div>
      {description && (
        <p className="mt-10 max-w-2xl text-gray-300 leading-relaxed whitespace-pre-line">{description}</p>
      )}
    </ShopLayout>
  )
}
