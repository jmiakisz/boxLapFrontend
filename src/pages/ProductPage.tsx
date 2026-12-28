import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductImage from '../components/ProductImage'
import ShopLayout from '../components/ShopLayout'
import { primaryButton } from '../components/ui'
import { useShop } from '../hooks/useShop'
import { MAX_QUANTITY, useCart } from '../store/cartStore'
import { formatPrice } from '../utils/money'

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>()
  const { data: shop, isLoading, isError } = useShop()
  const { items, add } = useCart()
  const [picture, setPicture] = useState(0)
  const product = shop?.products.find((p) => p.slug === slug)

  if (isLoading) return <ShopLayout title="Produkt"><p className="text-gray-400">Ładowanie…</p></ShopLayout>
  if (!shop || !product) {
    return (
      <ShopLayout title="Produkt">
        <p className="text-red-400">{isError ? 'Nie udało się wczytać produktu. Odśwież stronę.' : 'Nie ma takiego produktu.'}</p>
      </ShopLayout>
    )
  }
  const inCart = items[product.id] ?? 0
  const limit = Math.min(MAX_QUANTITY, product.stock)

  return (
    <ShopLayout title={product.name}>
      <div className="grid md:grid-cols-2 gap-10">
        <div className="space-y-3">
          <ProductImage id={product.images[picture]} alt={product.name} className="w-full aspect-[4/3] rounded-xl" />
          {product.images.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {product.images.map((id, i) => (
                <button key={id} type="button" onClick={() => setPicture(i)} aria-label={`Zdjęcie ${i + 1}`}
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
          {product.tagline && <p className="text-gray-300">{product.tagline}</p>}
          <p className="text-2xl font-bold">
            {formatPrice(product.price)} <span className="text-sm font-normal text-gray-400">brutto, plus dostawa</span>
          </p>
          {!shop.open ? (
            <p className="text-gray-300">Sprzedaż ruszy wkrótce.</p>
          ) : product.stock <= 0 ? (
            <p className="text-gray-300">Chwilowo niedostępny.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" disabled={inCart >= limit} onClick={() => add(product.id)} className={primaryButton}>
                Dodaj do koszyka
              </button>
              {inCart > 0 && <Link to="/cart" className="text-sm underline">W koszyku: {inCart}. Przejdź do koszyka</Link>}
            </div>
          )}
          {shop.open && shop.dispatchDays && (
            <p className="text-sm text-gray-400">Wysyłka w ciągu {shop.dispatchDays} dni roboczych. 14 dni na zwrot.</p>
          )}
          {product.features.length > 0 && (
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
              {product.features.map((f) => <li key={f}>{f}</li>)}
            </ul>
          )}
        </div>
      </div>
      {product.description && (
        <p className="mt-10 max-w-2xl text-gray-300 leading-relaxed whitespace-pre-line">{product.description}</p>
      )}
    </ShopLayout>
  )
}
