import { Link, Navigate } from 'react-router-dom'
import ProductImage from '../components/ProductImage'
import SiteHeader from '../components/SiteHeader'
import { localized, priceOf, useCurrency, useShop } from '../hooks/useShop'
import type { Text } from '../i18n'
import { formatPrice } from '../utils/money'
import { tr } from '../i18n'

const FEATURES: [Text, Text][] = [
  ['Liczy okrążenia sam', 'GPS wykrywa przejazd przez linię startu i mety. Jedziesz, a czasy zapisują się same.'],
  ['Pokazuje, gdzie tracisz', 'Prędkość i przeciążenia na całym okrążeniu oraz porównanie z Twoim najlepszym czasem.'],
  ['Łączy się z telefonem', 'Aplikacja LapBox pokazuje czasy na żywo i zapisuje historię Twoich sesji.'],
]

const pillButton = 'inline-block text-sm font-semibold px-6 py-3 rounded-lg transition-colors'

/** Strona główna = sklep; społeczność ma własną sekcję niżej i miejsce w menu. */
export default function HomePage() {
  const { data: shop, isLoading, isError } = useShop()
  const currency = useCurrency()
  const products = shop?.products ?? []

  // Sklep tylko dla zalogowanych: goście zaczynają od rekordów
  if (shop?.locked) return <Navigate to="/tracks" replace />
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <title>{tr('LapBox: pomiar czasu okrążeń')}</title>
      <SiteHeader />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20 grid md:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">{tr('Każde okrążenie ma swój czas')}</h1>
          <p className="text-lg text-gray-300">
            {tr('LapBox mierzy okrążenia na torze motocyklem i samochodem. Bez bramek i fotokomórek.')}
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="#products" className={`${pillButton} bg-red-600 hover:bg-red-700`}>{tr('Zobacz produkty')}</a>
            <Link to="/tracks" className={`${pillButton} bg-gray-800 hover:bg-gray-700`}>{tr('Rekordy torów')}</Link>
          </div>
        </div>
        <figure>
          <img src="/lapbox.webp" width={1100} height={886} alt={tr('Urządzenie LapBox-01')} className="w-full h-auto" />
          <figcaption className="text-xs text-gray-400 text-center mt-3">{tr('Wizualizacja')}</figcaption>
        </figure>
      </section>

      <section className="border-y border-gray-800 bg-gray-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-3 gap-8">
          {FEATURES.map(([title, text]) => (
            <div key={title}>
              <h2 className="font-semibold mb-2">{tr(title)}</h2>
              <p className="text-sm text-gray-300 leading-relaxed">{tr(text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="products" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <h2 className="text-2xl font-bold mb-6">{tr('Produkty')}</h2>
        {isLoading && <p className="text-gray-400">{tr('Ładowanie…')}</p>}
        {isError && <p className="text-red-400">{tr('Nie udało się wczytać produktów. Odśwież stronę.')}</p>}
        {shop && products.length === 0 && <p className="text-gray-300">{tr('Sprzedaż ruszy wkrótce.')}</p>}
        <div className="grid sm:grid-cols-2 gap-6">
          {products.map((p) => (
            <Link key={p.id} to={`/product/${p.slug}`}
              className="bg-gray-900 border border-gray-800 hover:border-red-600 rounded-xl overflow-hidden transition-colors">
              <ProductImage id={p.images[0]} alt={p.name} className="w-full aspect-[4/3]" />
              <div className="p-5 space-y-1">
                <h3 className="font-semibold text-lg">{p.name}</h3>
                {localized(p).tagline && <p className="text-sm text-gray-300">{localized(p).tagline}</p>}
                <p className="font-bold pt-2">{formatPrice(priceOf(p, currency), currency)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="text-xl font-bold">{tr('Społeczność')}</h2>
            <p className="text-sm text-gray-300">
              {tr('Rekordy torów, mapy i wykresy okrążeń obejrzysz bez konta. Po zalogowaniu zobaczysz swoje czasy i zorganizujesz event dla znajomych.')}
            </p>
          </div>
          <Link to="/tracks" className={`${pillButton} bg-gray-800 hover:bg-gray-700`}>{tr('Zobacz rekordy')}</Link>
        </div>
      </section>
    </div>
  )
}
