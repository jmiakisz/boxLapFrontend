import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addProductImage, changeStock, createProduct, deleteProduct, getAllProducts, getOrders, getShopSettings,
  removeProductImage, returnOrder, saveShopSettings, shipOrder, updateProduct, type ProductDraft, type SettingsView,
} from '../api/shop'
import ConfirmButton from '../components/ConfirmButton'
import ProductImage from '../components/ProductImage'
import { cardClass, inputClass, primaryButton, sectionTitle } from '../components/ui'
import type { Order, Product } from '../types'
import { errorMessage } from '../utils/errors'
import { formatPrice, parsePrice } from '../utils/money'
import { countryName } from '../utils/countries'
import { STATUS_LABEL } from '../utils/orderStatus'

const linkButton = 'text-xs text-gray-300 underline hover:text-white cursor-pointer disabled:opacity-50'
const priceText = (grosze: number | null | undefined) => (grosze == null ? '' : (grosze / 100).toFixed(2).replace('.', ','))
const Failure = ({ error, text }: { error: unknown; text: string }) =>
  error ? <p className="text-sm text-red-400">{errorMessage(error, text)}</p> : null

// ── Zamówienia ───────────────────────────────────────────────────────────────

export function Orders() {
  const [all, setAll] = useState(false)
  const { data: orders = [], isLoading, isError } = useQuery({
    queryKey: ['admin-orders'], queryFn: getOrders, refetchInterval: 60_000,
  })
  const shown = orders.filter((o) => all || o.status === 'PAID' || (o.withdrawalAt && o.status !== 'RETURNED'))
  return (
    <section className="space-y-4">
      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="w-4 h-4 accent-red-600" />
        Pokaż też wysłane, zwrócone i nieopłacone
      </label>
      {isLoading && <p className="text-gray-400 text-sm">Ładowanie…</p>}
      {isError && <p className="text-red-400 text-sm">Błąd ładowania zamówień.</p>}
      {!isLoading && !isError && shown.length === 0 && <p className="text-gray-400 text-sm">Nic do zrobienia.</p>}
      {shown.map((o) => <OrderCard key={o.id} order={o} />)}
    </section>
  )
}

function OrderCard({ order: o }: { order: Order }) {
  const qc = useQueryClient()
  const [tracking, setTracking] = useState('')
  const [restock, setRestock] = useState(true)
  const onSuccess = () => {
    qc.invalidateQueries({ queryKey: ['admin-orders'] })
    qc.invalidateQueries({ queryKey: ['admin-products'] })
  }
  const ship = useMutation({ mutationFn: () => shipOrder(o.number, tracking), onSuccess })
  const giveBack = useMutation({ mutationFn: () => returnOrder(o.number, restock), onSuccess })

  return (
    <article className={`${cardClass} text-sm space-y-3`}>
      <div className="flex flex-wrap justify-between gap-3">
        <h3 className="font-semibold">{o.number}{o.test && <span className="text-yellow-400"> TEST</span>}</h3>
        <span>{STATUS_LABEL[o.status]} · {new Date(o.createdAt).toLocaleString('pl-PL')}</span>
      </div>
      {o.withdrawalAt && <p className="text-yellow-400">⚠ Odstąpienie od umowy: {new Date(o.withdrawalAt).toLocaleString('pl-PL')}</p>}
      <ul>{o.items.map((i) => <li key={i.productId}>{i.quantity} × {i.name}</li>)}</ul>
      <p className="font-semibold">{formatPrice(o.total, o.currency)}</p>
      <p className="text-gray-300">
        {o.name}, {o.phone}, {o.email}<br />
        {o.shipping === 'locker' ? `Paczkomat ${o.locker}` : `Kurier: ${o.street}, ${o.postcode} ${o.city}${o.country ? `, ${countryName(o.country)}` : ''}`}
        {o.nip && <><br />Faktura: {o.companyName}, NIP {o.nip}</>}
        {o.note && <><br />Uwagi: {o.note}</>}
        {o.trackingNumber && <><br />Przesyłka: {o.trackingNumber}</>}
      </p>
      {o.status === 'PAID' && (
        <form onSubmit={(e) => { e.preventDefault(); ship.mutate() }} className="flex flex-wrap gap-3">
          <input aria-label="Numer przesyłki" placeholder="Numer przesyłki" value={tracking} maxLength={60}
            onChange={(e) => setTracking(e.target.value)} className={`${inputClass} max-w-64`} />
          <button type="submit" disabled={ship.isPending} className={primaryButton}>Wysłane</button>
        </form>
      )}
      {(o.status === 'PAID' || o.status === 'SHIPPED') && (
        <div className="flex flex-wrap items-center gap-4">
          <ConfirmButton label="Oznacz jako zwrot" question="Pieniądze oddane w panelu Stripe?"
            disabled={giveBack.isPending} onConfirm={() => giveBack.mutate()} />
          <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
            <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="accent-red-600" />
            towar wraca na stan
          </label>
        </div>
      )}
      <Failure error={ship.error ?? giveBack.error} text="Nie udało się zapisać." />
    </article>
  )
}

// ── Produkty ─────────────────────────────────────────────────────────────────

export function Products() {
  const { data: products = [], isLoading, isError } = useQuery({ queryKey: ['admin-products'], queryFn: getAllProducts })
  const [editing, setEditing] = useState<string | null>(null) // id albo "new"
  return (
    <section className="space-y-4">
      {isLoading && <p className="text-gray-400 text-sm">Ładowanie…</p>}
      {isError && <p className="text-red-400 text-sm">Błąd ładowania produktów.</p>}
      {products.map((p) => editing === p.id
        ? <ProductForm key={p.id} product={p} position={p.position} onClose={() => setEditing(null)} />
        : <ProductCard key={p.id} product={p} onEdit={() => setEditing(p.id)} />)}
      {editing === 'new'
        ? <ProductForm position={products.length} onClose={() => setEditing(null)} />
        : <button type="button" onClick={() => setEditing('new')} className={primaryButton}>Dodaj produkt</button>}
    </section>
  )
}

function useRefreshProducts() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['admin-products'] })
    qc.invalidateQueries({ queryKey: ['shop'] })
  }
}

function ProductCard({ product: p, onEdit }: { product: Product; onEdit: () => void }) {
  const onSuccess = useRefreshProducts()
  const [change, setChange] = useState('')
  const stock = useMutation({
    mutationFn: () => changeStock(p.id, Number(change)),
    onSuccess: () => { setChange(''); onSuccess() },
  })
  const upload = useMutation({
    mutationFn: async (files: File[]) => { for (const f of files) await addProductImage(p.id, f) },
    onSettled: onSuccess,
  })
  const removeImage = useMutation({ mutationFn: (id: string) => removeProductImage(p.id, id), onSuccess })
  const remove = useMutation({ mutationFn: () => deleteProduct(p.id), onSuccess })

  return (
    <article className={`${cardClass} text-sm space-y-4`}>
      <div className="flex flex-wrap justify-between gap-3">
        <h3 className="font-semibold">{p.name} <span className="text-gray-400 font-normal">{formatPrice(p.price)}{p.priceEur && ` / ${formatPrice(p.priceEur, 'eur')}`}</span></h3>
        <span className={p.active ? 'text-green-400' : 'text-gray-400'}>{p.active ? '✓ widoczny' : 'ukryty'}</span>
      </div>
      <div className="flex flex-wrap gap-3">
        {p.images.map((id) => (
          <div key={id} className="space-y-1 text-center">
            <ProductImage id={id} alt={p.name} className="w-20 h-20 rounded-lg" />
            <ConfirmButton label="usuń" question="Usunąć?" disabled={removeImage.isPending} onConfirm={() => removeImage.mutate(id)} />
          </div>
        ))}
        <label className="w-20 h-20 rounded-lg border border-dashed border-gray-600 flex items-center justify-center text-xs text-gray-300 cursor-pointer hover:border-gray-400 focus-within:border-white">
          {upload.isPending ? 'Wysyłam…' : '+ zdjęcie'}
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={upload.isPending}
            onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) upload.mutate(f) }} />
        </label>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); stock.mutate() }} className="flex flex-wrap items-center gap-3">
        <span>Na stanie: <strong>{p.stock}</strong></span>
        <input type="number" required aria-label="Zmiana stanu" placeholder="np. 10 lub -1" value={change}
          onChange={(e) => setChange(e.target.value)} className={`${inputClass} max-w-36`} />
        <button type="submit" disabled={stock.isPending} className={linkButton}>Zmień stan o tyle</button>
      </form>
      <div className="flex gap-5">
        <button type="button" onClick={onEdit} className={linkButton}>Edytuj</button>
        <ConfirmButton label="Usuń produkt" question="Usunąć produkt i zdjęcia?" disabled={remove.isPending} onConfirm={() => remove.mutate()} />
      </div>
      <Failure error={stock.error ?? upload.error ?? removeImage.error ?? remove.error} text="Nie udało się zapisać." />
    </article>
  )
}

const slugify = (name: string) =>
  name.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

function ProductForm({ product, position, onClose }: { product?: Product; position: number; onClose: () => void }) {
  const refresh = useRefreshProducts()
  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [tagline, setTagline] = useState(product?.tagline ?? '')
  const [price, setPrice] = useState(priceText(product?.price))
  const [features, setFeatures] = useState(product?.features.join('\n') ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [priceEur, setPriceEur] = useState(priceText(product?.priceEur))
  const [taglineEn, setTaglineEn] = useState(product?.taglineEn ?? '')
  const [featuresEn, setFeaturesEn] = useState(product?.featuresEn.join('\n') ?? '')
  const [descriptionEn, setDescriptionEn] = useState(product?.descriptionEn ?? '')
  const [active, setActive] = useState(product?.active ?? false)
  const [order, setOrder] = useState(String(position))
  const [badPrice, setBadPrice] = useState(false)
  const save = useMutation({
    mutationFn: (p: ProductDraft) => (product ? updateProduct(product.id, p) : createProduct(p)),
    onSuccess: () => { refresh(); onClose() },
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const amount = parsePrice(price)
    const amountEur = priceEur.trim() ? parsePrice(priceEur) : null
    const wrong = amount === null || (!!priceEur.trim() && amountEur === null)
    setBadPrice(wrong)
    if (amount === null || wrong) return
    save.mutate({
      name, slug: slug || slugify(name), tagline, price: amount, description, active, position: Number(order),
      features: lines(features), priceEur: amountEur, taglineEn, descriptionEn, featuresEn: lines(featuresEn),
    })
  }
  const label = 'block text-sm text-gray-300 space-y-1.5'
  return (
    <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      <h3 className={sectionTitle}>{product ? 'Edycja produktu' : 'Nowy produkt'}</h3>
      <label className={label}><span>Nazwa</span>
        <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></label>
      <label className={label}><span>Krótkie hasło (opcjonalnie)</span>
        <input maxLength={200} value={tagline} onChange={(e) => setTagline(e.target.value)} className={inputClass} /></label>
      <div className="grid sm:grid-cols-4 gap-4">
        <label className={label}><span>Cena brutto (zł)</span>
          <input required inputMode="decimal" placeholder="499,00" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} /></label>
        <label className={label}><span>Cena brutto (€)</span>
          <input inputMode="decimal" placeholder="opcjonalnie" value={priceEur} onChange={(e) => setPriceEur(e.target.value)} className={inputClass} /></label>
        <label className={label}><span>Adres strony</span>
          <input maxLength={60} placeholder={slugify(name)} value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass} /></label>
        <label className={label}><span>Kolejność</span>
          <input type="number" required value={order} onChange={(e) => setOrder(e.target.value)} className={inputClass} /></label>
      </div>
      <label className={label}><span>Cechy, każda w nowej linii</span>
        <textarea rows={5} value={features} onChange={(e) => setFeatures(e.target.value)} className={inputClass} /></label>
      <label className={label}><span>Opis</span>
        <textarea rows={8} maxLength={10000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></label>
      <h4 className={sectionTitle}>Po angielsku</h4>
      <p className="text-sm text-gray-400">Puste pole oznacza, że na angielskiej stronie pokaże się polski tekst.</p>
      <label className={label}><span>Krótkie hasło po angielsku</span>
        <input maxLength={200} value={taglineEn} onChange={(e) => setTaglineEn(e.target.value)} className={inputClass} /></label>
      <label className={label}><span>Cechy po angielsku, każda w nowej linii</span>
        <textarea rows={5} value={featuresEn} onChange={(e) => setFeaturesEn(e.target.value)} className={inputClass} /></label>
      <label className={label}><span>Opis po angielsku</span>
        <textarea rows={8} maxLength={10000} value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} className={inputClass} /></label>
      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 accent-red-600" />
        Widoczny na stronie
      </label>
      {!product && <p className="text-sm text-gray-400">Zdjęcia i liczbę sztuk dodasz po zapisaniu.</p>}
      {badPrice && <p className="text-sm text-red-400">Podaj cenę, np. 499,00.</p>}
      <Failure error={save.error} text="Nie udało się zapisać produktu." />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={save.isPending} className={primaryButton}>Zapisz</button>
        <button type="button" onClick={onClose} className="text-sm text-gray-400 hover:text-white cursor-pointer">Anuluj</button>
      </div>
    </form>
  )
}

// ── Ustawienia ───────────────────────────────────────────────────────────────

export function ShopConfig() {
  const { data, isError } = useQuery({ queryKey: ['admin-shop'], queryFn: getShopSettings, refetchOnMount: 'always' })
  if (isError) return <p className="text-red-400 text-sm">Nie udało się wczytać ustawień.</p>
  if (!data) return <p className="text-gray-400 text-sm">Ładowanie…</p>
  return <ConfigForm view={data} />
}

const DELIVERY = [
  ['Paczkomat', 'lockerPrice', 'lockerPriceEur'],
  ['Kurier w Polsce', 'courierPrice', 'courierPriceEur'],
  ['Kurier do innych krajów UE', 'euPrice', 'euPriceEur'],
] as const
type PriceKey = (typeof DELIVERY)[number][1 | 2]

function ConfigForm({ view }: { view: SettingsView }) {
  const qc = useQueryClient()
  const s = view.settings
  const [open, setOpen] = useState(s.open)
  const [membersOnly, setMembersOnly] = useState(s.membersOnly)
  const [prices, setPrices] = useState(() => Object.fromEntries(
    DELIVERY.flatMap(([, pln, eur]) => [pln, eur]).map((key) => [key, priceText(s[key])])) as Record<PriceKey, string>)
  const [days, setDays] = useState(s.dispatchDays?.toString() ?? '')
  const [bad, setBad] = useState(false)
  const save = useMutation({
    mutationFn: saveShopSettings,
    onSuccess: (saved) => {
      qc.setQueryData(['admin-shop'], saved)
      qc.invalidateQueries({ queryKey: ['shop'] })
    },
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = {} as Record<PriceKey, number | null>
    let wrong = false
    for (const key of Object.keys(prices) as PriceKey[]) {
      parsed[key] = prices[key].trim() ? parsePrice(prices[key]) : null
      if (prices[key].trim() && parsed[key] === null) wrong = true
    }
    setBad(wrong)
    if (!wrong) save.mutate({ ...parsed, open, membersOnly, dispatchDays: days ? Number(days) : null })
  }
  return (
    <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      {view.missing && <p className="text-sm text-yellow-400">⚠ Sklep nie przyjmie zamówień: {view.missing}.</p>}
      {DELIVERY.map(([name, ...keys]) => (
        <div key={name} className="grid sm:grid-cols-[1fr_8rem_8rem] items-center gap-3 text-sm text-gray-300">
          <span>{name}</span>
          {keys.map((key, i) => (
            <input key={key} inputMode="decimal" aria-label={`${name} (${i ? '€' : 'zł'})`} placeholder={i ? '€' : 'zł'} value={prices[key]}
              onChange={(e) => setPrices((p) => ({ ...p, [key]: e.target.value }))} className={inputClass} />
          ))}
        </div>
      ))}
      <div className="max-w-60 text-sm text-gray-300">
        <label className="space-y-1.5"><span>Wysyłka w ciągu (dni robocze)</span>
          <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} className={inputClass} /></label>
      </div>
      <p className="text-sm text-gray-400">Puste pole wyłącza ten sposób dostawy, a 0 oznacza dostawę bezpłatną.
        Euro pojawi się na stronie, gdy każdy widoczny produkt i choć jedna dostawa mają cenę w €.</p>
      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="w-4 h-4 accent-red-600" />
        Sklep otwarty
      </label>
      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" checked={membersOnly} onChange={(e) => setMembersOnly(e.target.checked)} className="w-4 h-4 accent-red-600" />
        Sklep widoczny tylko dla zalogowanych
      </label>
      {bad && <p className="text-sm text-red-400">Podaj cenę dostawy, np. 14,99.</p>}
      <Failure error={save.error} text="Nie udało się zapisać." />
      {save.isSuccess && <p className="text-sm text-green-400">✓ Zapisane</p>}
      <button type="submit" disabled={save.isPending} className={primaryButton}>Zapisz</button>
    </form>
  )
}
