import axios from 'axios'

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retry?: boolean
  }
}

const oauthUrl = import.meta.env.VITE_GOOGLE_OAUTH_URL as string | undefined
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined

function resolveApiBaseUrl(): string {
  if (apiBaseUrl) return apiBaseUrl
  if (oauthUrl) return `${new URL(oauthUrl).origin}/api/v1`
  return '/api/v1'
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export const AUTH_EXPIRED_EVENT = 'beacon:auth-expired'
export const ACCESS_TOKEN_KEY = 'beacon.accessToken'
export const TOKEN_REFRESHED_EVENT = 'beacon:token-refreshed'

interface RefreshTokenResponse {
  data?: { accessToken?: string } | null
}

let refreshRequest: Promise<string> | null = null

export const refreshAccessToken = (): Promise<string> => {
  if (!refreshRequest) {
    refreshRequest = api.post<RefreshTokenResponse>('/auth/refresh-token')
      .then(({ data }) => {
        const accessToken = data.data?.accessToken
        if (!accessToken) throw new Error('The refresh response did not include an access token.')
        sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
        window.dispatchEvent(new Event(TOKEN_REFRESHED_EVENT))
        return accessToken
      })
      .finally(() => { refreshRequest = null })
  }
  return refreshRequest
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error)
    }

    const request = error.config
    if (!request.headers?.Authorization || request._retry) {
      if (request._retry) window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      return Promise.reject(error)
    }

    request._retry = true
    try {
      const accessToken = await refreshAccessToken()
      request.headers.Authorization = `Bearer ${accessToken}`
      return await api(request)
    } catch (refreshError) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      return Promise.reject(refreshError)
    }
  },
)

export interface ApiResponse<T> {
  status: number
  message: string
  data: T | null
}

export default api
