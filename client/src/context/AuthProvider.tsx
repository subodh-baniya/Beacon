import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { exchangeAccessCode, logoutRequest } from '../services/auth.service'
import { ACCESS_TOKEN_KEY, AUTH_EXPIRED_EVENT, TOKEN_REFRESHED_EVENT, refreshAccessToken } from '../services/api'
import { AuthContext } from './auth-context'
import { getCurrentUser } from '../services/user.service'
import type { UserProfile } from '../types/user'

const USER_ID_KEY = 'beacon.userId'

function readCallbackCredentials(): { code: string; userId: string } | null {
  const params = new URLSearchParams(window.location.search)
  const rawCode = params.get('accessToken')
  const malformedUserSeparator = rawCode?.indexOf('?userId=') ?? -1
  const code = malformedUserSeparator >= 0 ? rawCode?.slice(0, malformedUserSeparator) : rawCode
  const userId = params.get('userId') ?? (malformedUserSeparator >= 0 ? rawCode?.slice(malformedUserSeparator + 8) : null)
  return code && userId ? { code, userId } : null
}

function tokenClaims(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))) as Record<string, unknown>
  } catch {
    return null
  }
}

function userIdFromToken(token: string): string | null {
  const claims = tokenClaims(token)
  const value = claims?.userId ?? claims?.sub ?? claims?.id
  return typeof value === 'string' && value ? value : null
}

function isTokenValid(token: string): boolean {
  const claims = tokenClaims(token)
  const expiresAt = claims?.exp
  return typeof expiresAt === 'number' && expiresAt * 1000 > Date.now() + 30_000
}

function saveIdentity(userId: string): void {
  // User ID is not a credential; the refresh token remains in the HTTP-only cookie.
  localStorage.setItem(USER_ID_KEY, userId)
  sessionStorage.setItem(USER_ID_KEY, userId)
}

function clearIdentity(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(USER_ID_KEY)
  localStorage.removeItem(USER_ID_KEY)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const credentials = readCallbackCredentials()
    if (credentials) window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.hash}`)

    const storedToken = sessionStorage.getItem(ACCESS_TOKEN_KEY)
    const storedUserId = localStorage.getItem(USER_ID_KEY) ?? sessionStorage.getItem(USER_ID_KEY)

    async function initialize(): Promise<void> {
      try {
        if (credentials) {
          const token = await exchangeAccessCode(credentials.code, credentials.userId)
          sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
          saveIdentity(credentials.userId)
          setAccessToken(token)
          setUserId(credentials.userId)
          const pendingRoute = sessionStorage.getItem('beacon.after-login-route')
          if (pendingRoute?.startsWith('/') && !pendingRoute.startsWith('//')) {
            sessionStorage.removeItem('beacon.after-login-route')
            window.location.replace(pendingRoute)
            return
          }
          void getCurrentUser(token).then(setProfile).catch(() => setProfile(null))
          return
        }

        const candidateToken = storedToken
        const candidateUserId = storedUserId ?? (candidateToken ? userIdFromToken(candidateToken) : null)
        if (candidateToken && candidateUserId && isTokenValid(candidateToken)) {
          saveIdentity(candidateUserId)
          setAccessToken(candidateToken)
          setUserId(candidateUserId)
          void getCurrentUser(candidateToken).then(setProfile).catch(() => setProfile(null))
          return
        }

        // The refresh credential is an HTTP-only cookie. Never read or persist it in JS.
        const refreshedToken = await refreshAccessToken()
        const refreshedUserId = storedUserId ?? userIdFromToken(refreshedToken)
        if (!refreshedUserId) throw new Error('Your session could not be restored. Please sign in again.')
        saveIdentity(refreshedUserId)
        setAccessToken(refreshedToken)
        setUserId(refreshedUserId)
        void getCurrentUser(refreshedToken).then(setProfile).catch(() => setProfile(null))
      } catch (initializeError: unknown) {
        clearIdentity()
        setAccessToken(null)
        setUserId(null)
        setProfile(null)
        if (credentials) setError(initializeError instanceof Error ? initializeError.message : 'Could not complete sign-in.')
      } finally {
        setIsLoading(false)
      }
    }

    void initialize()
  }, [])

  useEffect(() => {
    function handleTokenRefreshed(): void {
      const token = sessionStorage.getItem(ACCESS_TOKEN_KEY)
      if (!token) return
      setAccessToken(token)
      const id = localStorage.getItem(USER_ID_KEY) ?? sessionStorage.getItem(USER_ID_KEY) ?? userIdFromToken(token)
      if (id) {
        saveIdentity(id)
        setUserId(id)
      }
    }

    function handleAuthExpired(): void {
      clearIdentity()
      setAccessToken(null)
      setUserId(null)
      setProfile(null)
    }

    window.addEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed)
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    return () => {
      window.removeEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed)
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])
  const logout = useCallback(async () => {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY)
    try {
      if (token) await logoutRequest(token)
    } finally {
      clearIdentity()
      setAccessToken(null)
      setUserId(null)
      setProfile(null)
    }
  }, [])

  return <AuthContext.Provider value={{ accessToken, userId, profile, isLoading, isAuthenticated: Boolean(accessToken && userId), error, clearError, logout }}>{children}</AuthContext.Provider>
}
