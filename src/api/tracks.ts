import client from './client'
import type { Track } from '../types'

export const getTracks = () =>
  client.get<Track[]>('/tracks').then((r) => r.data)

export const getTrack = (id: string) =>
  client.get<Track>(`/tracks/${id}`).then((r) => r.data)

export const deleteTrack = (id: string) => client.delete(`/tracks/${id}`)
