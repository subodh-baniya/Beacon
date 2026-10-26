type ApiResult<T> = { data: T; message?: string }

const API_BASE = import.meta.env.VITE_API_URL ?? ''

export function authUrl() {
  return `${API_BASE}/api/v1/auth/google`
}

export function startGoogleLogin() {
  window.location.assign(authUrl())
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const request = () => fetch(`${API_BASE}/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  let response = await request()
  if (response.status === 401 && path !== '/auth/refresh' && path !== '/auth/logout') {
    const refreshed = await fetch(`${API_BASE}/api/v1/auth/refresh`, { method: 'POST', credentials: 'include' })
    if (refreshed.ok) response = await request()
  }

  if (!response.ok) {
    throw new Error(response.status === 401 ? 'Sign in to continue.' : 'Could not complete the request.')
  }
  const result = await response.json() as ApiResult<T>
  return result.data
}
