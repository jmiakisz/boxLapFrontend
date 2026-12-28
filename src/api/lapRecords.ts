import client from './client'
import type { LapRecord, LapWithTrace } from '../types'

export interface LeaderboardFilters {
  type?: string
  category?: string
  tyreType?: string
  minCc?: number
  maxCc?: number
  minHp?: number
  maxHp?: number
}

/** Filtruje serwer: najlepszy czas kierowcy wybierany jest spośród pasujących pojazdów. */
export const getLeaderboard = (trackId: string, filters: LeaderboardFilters = {}) =>
  client.get<LapRecord[]>('/lap-records/leaderboard', { params: { trackId, ...filters } }).then((r) => r.data)

export const getMyLaps = () => client.get<LapRecord[]>('/lap-records/mine').then((r) => r.data)

export const getLap = (id: string) => client.get<LapWithTrace>(`/lap-records/${id}`).then((r) => r.data)

export const deleteLap = (id: string) => client.delete(`/lap-records/${id}`)
