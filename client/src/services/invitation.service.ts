import api, { type ApiResponse } from './api'
import type { CreateInvitationInput, CreateInvitationResult, ProjectInvitation } from '../types/invitation'

function authHeaders(accessToken: string) {
  return { Authorization: `Bearer ${accessToken}` }
}

export async function getProjectInvitations(projectId: string, accessToken: string): Promise<ProjectInvitation[]> {
  const response = await api.get<ApiResponse<ProjectInvitation[]>>(`/invitations/project/${encodeURIComponent(projectId)}`, {
    headers: authHeaders(accessToken),
  })
  return response.data.data ?? []
}

export async function createProjectInvitation(input: CreateInvitationInput, accessToken: string): Promise<CreateInvitationResult> {
  const response = await api.post<ApiResponse<CreateInvitationResult>>('/invitations/create-invitation', input, {
    headers: authHeaders(accessToken),
  })
  if (!response.data.data?.invitation) throw new Error(response.data.message || 'The invitation could not be created.')
  return response.data.data
}

export async function revokeProjectInvitation(invitationId: string, accessToken: string): Promise<void> {
  await api.delete(`/invitations/${encodeURIComponent(invitationId)}`, {
    headers: authHeaders(accessToken),
  })
}
