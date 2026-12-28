import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthResponse } from '../types'

interface AuthState {
  token: string | null
  nickname: string | null
  email: string | null
  login: (data: AuthResponse) => void
  logout: () => void
}

function isExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload)) as { exp?: number }
    return typeof exp === 'number' && exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      nickname: null,
      email: null,
      login: ({ token, nickname, email }) => set({ token, nickname, email }),
      logout: () => set({ token: null, nickname: null, email: null }),
    }),
    {
      name: 'boxlap-auth',
      // Token wygasły między wizytami: od razu wylogowany, nie dopiero po błędzie 401
      merge: (saved, current) => {
        const state = { ...current, ...(saved as Partial<AuthState> | undefined) }
        return state.token && isExpired(state.token) ? current : state
      },
    }
  )
)
