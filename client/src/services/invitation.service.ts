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

export async function getMyInvitations(accessToken: string, status?: string): Promise<ProjectInvitation[]> {
  const response = await api.get<ApiResponse<ProjectInvitation[]>>('/invitations', {
    headers: authHeaders(accessToken),
    params: status ? { status } : undefined,
  })
  return response.data.data ?? []
}

export async function getInvitationFromToken(token: string, accessToken: string): Promise<ProjectInvitation> {
  const response = await api.get<ApiResponse<ProjectInvitation>>(`/invitations/by-token/${encodeURIComponent(token)}`, {
    headers: authHeaders(accessToken),
  })
  if (!response.data.data) throw new Error(response.data.message || 'This invitation could not be validated.')
  return response.data.data
}

export async function acceptInvitation(invitationId: string, token: string, accessToken: string): Promise<void> {
  await api.post(`/invitations/${encodeURIComponent(invitationId)}/accept`, { token }, {
    headers: authHeaders(accessToken),
  })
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
