import client from './client'
import type { AdminLap, CompanyInfo, Track } from '../types'

export const getCompany = () => client.get<CompanyInfo>('/company').then((r) => r.data)

export const saveCompany = (info: CompanyInfo) => client.put<CompanyInfo>('/company', info).then((r) => r.data)

export const setTrackVerified = (id: string, verified: boolean) =>
  client.put<Track>(`/admin/tracks/${id}/verified`, { verified }).then((r) => r.data)

export const getAdminLaps = (flagged: boolean) =>
  client.get<AdminLap[]>('/admin/laps', { params: { flagged } }).then((r) => r.data)
