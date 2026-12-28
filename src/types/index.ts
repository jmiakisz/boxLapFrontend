// ── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  token: string
  nickname: string
  email: string
}

export interface Me {
  nickname: string
  email: string
  createdAt: string | null
  emailVerified: boolean
  inviteMails: boolean
  admin: boolean
}

/** Dane administratora serwisu; pola puste, dopóki nie zostaną wypełnione w panelu. */
export interface CompanyInfo {
  name: string | null
  address: string | null
  nip: string | null
  email: string | null
  phone: string | null
}

// ── Track ────────────────────────────────────────────────────────────────────

export interface GeoPoint {
  lat: number
  lon: number
}

export interface StartFinishLine {
  pointA: GeoPoint
  pointB: GeoPoint
}

export interface Track {
  id: string
  name: string
  country: string | null
  description: string | null
  lengthMeters: number | null
  userTrack: boolean
  osmId: number | null
  outline: GeoPoint[]
  startFinishLine: StartFinishLine | null
  finishLine: StartFinishLine | null
  verified: boolean
  createdAt: string
}

// ── LapRecord ────────────────────────────────────────────────────────────────

export interface VehicleInfo {
  type: 'motorcycle' | 'car'
  motoCategory: 'sport' | 'naked' | 'supermoto' | 'other' | null
  brand: string
  model: string
  displacementCc: number | null
  powerHp: number | null
  weightKg: number | null
  tyreType: 'slick' | 'semiSlick' | 'uhp' | 'road' | null
  modifications: string | null
}

export interface LapRecord {
  id: string
  trackId: string
  driverNickname: string
  vehicle: VehicleInfo | null
  lapDurationMs: number
  maxSpeedKmh: number
  recordedAt: string
  hasTrace?: boolean | null // null = nie wiadomo (starsze czasy)
}

export interface TrackPoint {
  lat: number
  lon: number
  speedKmh: number
  accelLongG: number
  accelLatG: number
  millis: number
}

export interface LapWithTrace extends LapRecord {
  smoothedPoints: TrackPoint[] | null
}

/** eventId ustawione = czas z eventu, trackId = z rankingu toru */
export interface AdminLap {
  id: string
  trackId: string | null
  eventId: string | null
  driverNickname: string
  lapDurationMs: number
  maxSpeedKmh: number
  recordedAt: string | null
  flag: string | null
}

// ── Event ────────────────────────────────────────────────────────────────────

export interface VehicleClass {
  id: string
  name: string
  minCc: number | null
  maxCc: number | null
  minHp: number | null
  maxHp: number | null
  types: string[]
  categories: string[]
}

export interface Event {
  id: string
  name: string
  trackId: string
  organizerNick: string
  startAt: string
  endAt: string
  invitedNicks: string[]
  acceptedNicks: string[]
  declinedNicks: string[]
  vehicleClasses: VehicleClass[]
  createdAt: string
}

export interface EventLap {
  id: string
  eventId: string
  vehicleClassId: string
  driverNickname: string
  lapDurationMs: number
  maxSpeedKmh: number
  vehicle: VehicleInfo | null
  recordedAt: string
}

// ── Sklep (kwoty brutto w groszach i centach) ──────────────────────────────────────────

export type Currency = 'pln' | 'eur'
export type ShippingMethod = 'locker' | 'courier' | 'eu'

export interface Product {
  id: string
  slug: string
  name: string
  tagline: string | null
  description: string | null
  features: string[]
  taglineEn: string | null
  descriptionEn: string | null
  featuresEn: string[]
  price: number // PLN
  priceEur: number | null
  stock: number
  active: boolean
  position: number
  images: string[]
}

export interface Shop {
  locked: boolean // trzeba się zalogować
  open: boolean
  testMode: boolean
  shippingPrices: Partial<Record<Currency, Partial<Record<ShippingMethod, number>>>>
  dispatchDays: number | null
  products: Product[]
}

export interface ShopSettings {
  open: boolean
  membersOnly: boolean
  courierPrice: number | null
  lockerPrice: number | null
  euPrice: number | null
  courierPriceEur: number | null
  lockerPriceEur: number | null
  euPriceEur: number | null
  dispatchDays: number | null
}

export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'RETURNED' | 'EXPIRED'

export interface Order {
  id: string
  number: string
  status: OrderStatus
  test: boolean
  items: { productId: string; name: string; price: number; quantity: number }[]
  shipping: ShippingMethod
  currency: Currency
  shippingPrice: number
  total: number
  name: string
  email: string
  phone: string
  street: string | null
  postcode: string | null
  city: string | null
  country: string | null
  locker: string | null
  companyName: string | null
  nip: string | null
  note: string | null
  dispatchDays: number | null
  trackingNumber: string | null
  paymentUrl: string | null
  createdAt: string
  withdrawalAt: string | null
}
