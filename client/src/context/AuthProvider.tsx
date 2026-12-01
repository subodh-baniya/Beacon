import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { exchangeAccessCode } from '../services/auth.service'
import { ACCESS_TOKEN_KEY, AUTH_EXPIRED_EVENT, TOKEN_REFRESHED_EVENT } from '../services/api'
import { AuthContext } from './auth-context'

const USER_ID_KEY = 'beacon.userId'

function readCallbackCredentials(): { code: string; userId: string } | null {
  const rawSearch = window.location.search.slice(1)
  const params = new URLSearchParams(rawSearch)
  const rawCode = params.get('accessToken')
  const malformedUserSeparator = rawCode?.indexOf('?userId=') ?? -1
  const code = malformedUserSeparator >= 0 ? rawCode?.slice(0, malformedUserSeparator) : rawCode
  const userId = params.get('userId') ?? (malformedUserSeparator >= 0 ? rawCode?.slice(malformedUserSeparator + 8) : null)

  if (!code || !userId) return null
  return { code, userId }
}

const initialCredentials = readCallbackCredentials()

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() => initialCredentials ? null : sessionStorage.getItem(ACCESS_TOKEN_KEY))
  const [userId, setUserId] = useState<string | null>(() => initialCredentials ? null : sessionStorage.getItem(USER_ID_KEY))
  const [isLoading, setIsLoading] = useState(Boolean(initialCredentials))
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (!initialCredentials || started.current) return
    started.current = true
    window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.hash}`)
    void exchangeAccessCode(initialCredentials.code, initialCredentials.userId)
      .then((token) => {
        sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
        sessionStorage.setItem(USER_ID_KEY, initialCredentials.userId)
        setAccessToken(token)
        setUserId(initialCredentials.userId)
      })
      .catch((exchangeError: unknown) => {
        setError(exchangeError instanceof Error ? exchangeError.message : 'Could not complete sign-in.')
      })
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    function handleTokenRefreshed(): void {
      setAccessToken(sessionStorage.getItem(ACCESS_TOKEN_KEY))
    }

    function handleAuthExpired(): void {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY)
      sessionStorage.removeItem(USER_ID_KEY)
      setAccessToken(null)
      setUserId(null)
    }

    window.addEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed)
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    return () => {
      window.removeEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed)
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return <AuthContext.Provider value={{ accessToken, userId, isLoading, error, clearError }}>{children}</AuthContext.Provider>
}
