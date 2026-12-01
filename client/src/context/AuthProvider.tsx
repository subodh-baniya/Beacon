import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { exchangeAccessCode } from '../services/auth.service'
import { AuthContext } from './auth-context'

const ACCESS_TOKEN_KEY = 'beacon.accessToken'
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

  const clearError = useCallback(() => setError(null), [])

  return <AuthContext.Provider value={{ accessToken, userId, isLoading, error, clearError }}>{children}</AuthContext.Provider>
}
