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
