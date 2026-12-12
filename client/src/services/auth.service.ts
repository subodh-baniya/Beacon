import api, { type ApiResponse } from './api'

interface AccessTokenData {
  accessToken: string
}

export async function exchangeAccessCode(accessTokenCode: string, userId: string): Promise<string> {
  const response = await api.get<ApiResponse<AccessTokenData>>('/auth/exchange-access-token', {
    params: { accessToken: accessTokenCode, userId },
  })

  if (!response.data.data?.accessToken) {
    throw new Error(response.data.message || 'The sign-in response did not include an access token.')
  }

  return response.data.data.accessToken
}

export async function logoutRequest(accessToken: string): Promise<void> {
  await api.post('/auth/logout', undefined, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}
