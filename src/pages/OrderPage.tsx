import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { getOrder, withdrawOrder } from '../api/shop'
import ShopLayout from '../components/ShopLayout'
import { cardClass, primaryButton, sectionTitle } from '../components/ui'
import { useCart } from '../store/cartStore'
import type { Order } from '../types'
import { errorMessage } from '../utils/errors'
import { formatPrice } from '../utils/money'
import { STATUS_LABEL } from '../utils/orderStatus'
import { formatDate } from '../utils/time'

/** /order/:number#<token> — tu wraca klient ze Stripe i tu prowadzi link z maila */
export default function OrderPage() {
  const { number } = useParams<{ number: string }>()
  const token = window.location.hash.slice(1)
  const paid = useCart((s) => s.paid)
  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', number, token],
    queryFn: () => getOrder(number!, token),
    refetchInterval: (q) => (q.state.data?.status === 'PENDING' ? 8000 : false),
  })
  const status = order?.status

  useEffect(() => {
    if (number && status === 'PAID') paid(number)
  }, [number, status, paid])

  if (isLoading) return <ShopLayout title="Zamówienie"><p className="text-gray-400">Sprawdzam płatność…</p></ShopLayout>
  if (!order) {
    return (
      <ShopLayout title="Zamówienie">
        <p className="text-red-400">{errorMessage(error, 'Nie znaleziono zamówienia.')} Otwórz link prosto z maila.</p>
      </ShopLayout>
    )
  }
  return (
    <ShopLayout title={`Zamówienie ${order.number}`}>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">
            {order.status === 'PAID' ? 'Dziękujemy za zamówienie!' : `Zamówienie ${order.number}`}
          </h1>
          <p className="text-gray-300 mt-2">{order.number} · {formatDate(order.createdAt)} · {STATUS_LABEL[order.status]}</p>
        </div>
        {order.test && <p className="text-sm text-yellow-400">⚠ Zamówienie testowe.</p>}
        {order.status === 'PENDING' && order.paymentUrl && (
          <div className={`${cardClass} space-y-3`}>
            <p className="text-sm text-gray-300">Czekamy na płatność. Towar rezerwujemy przez około pół godziny.</p>
            <a href={order.paymentUrl} className={`${primaryButton} inline-block`}>Zapłać {formatPrice(order.total)}</a>
          </div>
        )}
        {order.status === 'EXPIRED' && (
          <p className="text-gray-300">Płatność nie doszła do skutku. <Link to="/cart" className="underline">Wróć do koszyka</Link></p>
        )}
        {order.status === 'PAID' && order.dispatchDays && (
          <p className="text-gray-300">Wyślemy je w ciągu {order.dispatchDays} dni roboczych.</p>
        )}
        {order.trackingNumber && <p className="text-gray-300">Numer przesyłki: <strong>{order.trackingNumber}</strong></p>}

        <section className={`${cardClass} text-sm space-y-3`}>
          {order.items.map((i) => (
            <p key={i.productId} className="flex justify-between gap-4">
              <span>{i.quantity} × {i.name}</span><span>{formatPrice(i.price * i.quantity)}</span>
            </p>
          ))}
          <p className="flex justify-between gap-4 text-gray-300">
            <span>{order.shipping === 'locker' ? `Paczkomat ${order.locker}` : `Kurier: ${order.street}, ${order.postcode} ${order.city}`}</span>
            <span>{formatPrice(order.shippingPrice)}</span>
          </p>
          <p className="flex justify-between gap-4 font-bold border-t border-gray-800 pt-3">
            <span>Razem</span><span>{formatPrice(order.total)}</span>
          </p>
        </section>
        <Withdrawal order={order} token={token} />
      </div>
    </ShopLayout>
  )
}

/** Odstąpienie w dwóch krokach: przycisk, a potem wyraźne potwierdzenie (dyrektywa 2023/2673). */
function Withdrawal({ order, token }: { order: Order; token: string }) {
  const qc = useQueryClient()
  const [asking, setAsking] = useState(false)
  const withdraw = useMutation({
    mutationFn: () => withdrawOrder(order.number, token),
    onSuccess: (updated) => qc.setQueryData(['order', order.number, token], updated),
  })

  if (order.withdrawalAt) {
    return (
      <p className="text-sm text-gray-300">
        Oświadczenie o odstąpieniu od umowy przyjęte {new Date(order.withdrawalAt).toLocaleString('pl-PL')}. Dalsze
        kroki wysłaliśmy na {order.email}.
      </p>
    )
  }
  if (order.status !== 'PAID' && order.status !== 'SHIPPED') return null
  return (
    <section className="space-y-3 text-sm">
      <h2 className={sectionTitle}>Zwrot</h2>
      {!asking ? (
        <button type="button" onClick={() => setAsking(true)} className="underline text-gray-300 hover:text-white cursor-pointer">
          Odstąp od umowy tutaj
        </button>
      ) : (
        <div className={`${cardClass} space-y-4`}>
          <p>
            {order.name} odstępuje od umowy sprzedaży z zamówienia {order.number}. Potwierdzenie wyślemy na {order.email}.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" disabled={withdraw.isPending} onClick={() => withdraw.mutate()} className={primaryButton}>
              Potwierdź odstąpienie od umowy
            </button>
            <button type="button" onClick={() => setAsking(false)} className="text-gray-400 hover:text-white cursor-pointer">Anuluj</button>
          </div>
        </div>
      )}
      {withdraw.isError && <p className="text-red-400">{errorMessage(withdraw.error, 'Nie udało się wysłać oświadczenia.')}</p>}
    </section>
  )
}
