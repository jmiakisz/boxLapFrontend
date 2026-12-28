import client from './client'
import type { AuthResponse } from '../types'

export const login = (email: string, password: string) =>
  client.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data)

export const register = (nickname: string, email: string, password: string) =>
  client.post<AuthResponse>('/auth/register', { nickname, email, password }).then((r) => r.data)

export const checkNick = (nickname: string) =>
  client.get<{ taken: boolean }>(`/drivers/${encodeURIComponent(nickname)}/exists`).then((r) => r.data)

export const forgotPassword = (email: string) =>
  client.post('/auth/forgot-password', { email })

export const resetPassword = (token: string, password: string) =>
  client.post('/auth/reset-password', { token, password })
