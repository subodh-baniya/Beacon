import axios from 'axios'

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

export interface ApiResponse<T> {
  status: number
  message: string
  data: T | null
}

export default api
