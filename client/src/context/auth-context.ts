import { createContext } from 'react'

export interface AuthContextValue {
  accessToken: string | null
  userId: string | null
  isLoading: boolean
  error: string | null
  clearError: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
