import client from './client'
import type { Currency, Order, Product, ShippingMethod, Shop, ShopSettings } from '../types'

export interface OrderPayload {
  items: { productId: string; quantity: number }[]
  expectedTotal: number
  currency: Currency
  shipping: ShippingMethod
  name: string
  email: string
  phone: string
  street: string
  postcode: string
  city: string
  country: string
  locker: string
  companyName: string
  nip: string
  note: string
  acceptTerms: boolean
}

export const imageUrl = (id: string) => `/api/shop/images/${id}`

export const getShop = () => client.get<Shop>('/shop').then((r) => r.data)

export const placeOrder = (order: OrderPayload) =>
  client.post<{ number: string; token: string; paymentUrl: string }>('/shop/orders', order).then((r) => r.data)

const withToken = (token: string) => ({ headers: { 'X-Order-Token': token } })

export const getOrder = (number: string, token: string) =>
  client.get<Order>(`/shop/orders/${number}`, withToken(token)).then((r) => r.data)

export const withdrawOrder = (number: string, token: string) =>
  client.post<Order>(`/shop/orders/${number}/withdraw`, null, withToken(token)).then((r) => r.data)

// ── Panel admina ─────────────────────────────────────────────────────────────

export interface SettingsView {
  settings: ShopSettings
  missing: string | null
}

export type ProductDraft = Omit<Product, 'id' | 'images' | 'stock'>

export const getShopSettings = () => client.get<SettingsView>('/admin/shop/settings').then((r) => r.data)
export const saveShopSettings = (s: ShopSettings) =>
  client.put<SettingsView>('/admin/shop/settings', s).then((r) => r.data)

export const getAllProducts = () => client.get<Product[]>('/admin/shop/products').then((r) => r.data)
export const createProduct = (p: ProductDraft) =>
  client.post<Product>('/admin/shop/products', p).then((r) => r.data)
export const updateProduct = (id: string, p: ProductDraft) =>
  client.put<Product>(`/admin/shop/products/${id}`, p).then((r) => r.data)
export const changeStock = (id: string, change: number) =>
  client.post<Product>(`/admin/shop/products/${id}/stock`, { change }).then((r) => r.data)
export const deleteProduct = (id: string) => client.delete(`/admin/shop/products/${id}`)
export const addProductImage = (id: string, file: File) =>
  client.post<Product>(`/admin/shop/products/${id}/images`, file, {
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
  }).then((r) => r.data)
export const removeProductImage = (id: string, imageId: string) =>
  client.delete<Product>(`/admin/shop/products/${id}/images/${imageId}`).then((r) => r.data)

export const getOrders = () => client.get<Order[]>('/admin/shop/orders').then((r) => r.data)
export const shipOrder = (number: string, trackingNumber: string) =>
  client.post<Order>(`/admin/shop/orders/${number}/ship`, { trackingNumber }).then((r) => r.data)
export const returnOrder = (number: string, restock: boolean) =>
  client.post<Order>(`/admin/shop/orders/${number}/return`, { restock }).then((r) => r.data)
