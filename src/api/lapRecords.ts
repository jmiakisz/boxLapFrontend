import client from './client'
import type { LapRecord } from '../types'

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
