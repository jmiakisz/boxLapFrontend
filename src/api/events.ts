import client from './client'
import type { Event, EventLap, VehicleClass } from '../types'

interface CreateEventPayload {
  name: string
  trackId: string
  startAt: string
  endAt: string
  invitedNicks?: string[]
  vehicleClasses: Omit<VehicleClass, 'id'>[]
}

export const createEvent = (payload: CreateEventPayload) =>
  client.post<Event>('/events', payload).then((r) => r.data)

export const getEvents = (nick: string) =>
  client.get<Event[]>('/events', { params: { nick } }).then((r) => r.data)

export const getEvent = (id: string) =>
  client.get<Event>(`/events/${id}`).then((r) => r.data)

export const getLeaderboard = (eventId: string, classId: string) =>
  client.get<EventLap[]>(`/events/${eventId}/leaderboard`, { params: { classId } }).then((r) => r.data)

export const acceptEvent = (eventId: string) =>
  client.post<Event>(`/events/${eventId}/accept`).then((r) => r.data)

export const declineEvent = (eventId: string) =>
  client.post<Event>(`/events/${eventId}/decline`).then((r) => r.data)

export const inviteToEvent = (eventId: string, nick: string) =>
  client.post<Event>(`/events/${eventId}/invite`, { nick }).then((r) => r.data)

export const addEventClass = (eventId: string, vehicleClass: VehicleClass) =>
  client.post<Event>(`/events/${eventId}/classes`, vehicleClass).then((r) => r.data)
