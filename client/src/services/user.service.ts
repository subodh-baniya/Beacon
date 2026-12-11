import api, { type ApiResponse } from './api'
import type { UserProfile } from '../types/user'

export async function getCurrentUser(accessToken: string): Promise<UserProfile> {
  const response = await api.get<ApiResponse<UserProfile>>('/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!response.data.data) {
    throw new Error(response.data.message || 'Could not load your profile.')
  }

  return response.data.data
}
