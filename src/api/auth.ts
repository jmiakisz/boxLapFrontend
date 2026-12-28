import client from './client'
import type { AuthResponse, Me } from '../types'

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

export const verifyEmail = (token: string) => client.post('/auth/verify-email', { token })

export const resendVerification = () => client.post('/auth/resend-verification')

export const getMe = () => client.get<Me>('/auth/me').then((r) => r.data)

export const changePassword = (currentPassword: string, newPassword: string) =>
  client.post<AuthResponse>('/auth/change-password', { currentPassword, newPassword }).then((r) => r.data)

export const setInviteMails = (enabled: boolean) => client.put('/auth/invite-mails', { enabled })

export const deleteAccount = (password: string) => client.post('/auth/delete-account', { password })
