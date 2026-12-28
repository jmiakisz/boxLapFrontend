import type { OrderStatus } from '../types'

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Czeka na płatność',
  PAID: 'Opłacone',
  SHIPPED: 'Wysłane',
  RETURNED: 'Zwrócone',
  EXPIRED: 'Nieopłacone, anulowane',
}
