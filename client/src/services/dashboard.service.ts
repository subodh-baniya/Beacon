import api, { type ApiResponse } from './api'
import type { Project } from '../types/project'

export interface DashboardData {
  totalProjects: number
  recentProjects: Project[]
  pendingInvitationCount: number
  connectedIntegrationCount: number
}

export async function getDashboard(accessToken: string): Promise<DashboardData> {
  const response = await api.get<ApiResponse<DashboardData>>('/dashboard', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.data.data) throw new Error(response.data.message || 'Could not load dashboard data.')
  return response.data.data
}
