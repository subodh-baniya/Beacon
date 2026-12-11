import { createContext } from 'react'
import type { UserProfile } from '../types/user'

export interface AuthContextValue {
  accessToken: string | null
  userId: string | null
  profile: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null
  clearError: () => void
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
