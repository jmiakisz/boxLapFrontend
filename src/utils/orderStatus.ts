import type { Text } from '../i18n'
import type { OrderStatus } from '../types'

export const STATUS_LABEL: Record<OrderStatus, Text> = {
  PENDING: 'Czeka na płatność',
  PAID: 'Opłacone',
  SHIPPED: 'Wysłane',
  RETURNED: 'Zwrócone',
  EXPIRED: 'Nieopłacone, anulowane',
}
