import api, { type ApiResponse } from './api'
import type { CreateProjectInput, Project, ProjectMember, ProjectRole } from '../types/project'

export async function getProjects(accessToken: string): Promise<Project[]> {
  const response = await api.get<ApiResponse<Project[]>>('/projects', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return response.data.data ?? []
}

export async function getProjectOverview(projectId: string, accessToken: string): Promise<Project> {
  const response = await api.get<ApiResponse<Project>>(`/projects/${encodeURIComponent(projectId)}/overview`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.data.data) throw new Error(response.data.message || 'Could not load project overview.')
  return response.data.data
}

export async function createProject(input: CreateProjectInput, accessToken: string): Promise<Project> {
  const response = await api.post<ApiResponse<Project>>('/projects/create-project', input, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.data.data) throw new Error(response.data.message || 'The project could not be created.')
  return response.data.data
}

export async function getProjectMembers(projectId: string, accessToken: string): Promise<ProjectMember[]> {
  const response = await api.get<ApiResponse<ProjectMember[]>>(`/projects/${encodeURIComponent(projectId)}/members`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return response.data.data ?? []
}

export async function updateProjectMemberRole(projectId: string, memberUserId: string, newRole: ProjectRole, accessToken: string): Promise<ProjectMember> {
  const response = await api.put<ApiResponse<ProjectMember | ProjectMember[]>>('/projects/update-project-member-role', {
    projectId,
    memberUserId,
    newRole,
  }, { headers: { Authorization: `Bearer ${accessToken}` } })
  const member = Array.isArray(response.data.data) ? response.data.data[0] : response.data.data
  if (!member) throw new Error(response.data.message || 'The member role could not be updated.')
  return member
}

export async function removeProjectMember(projectId: string, memberUserId: string, accessToken: string): Promise<void> {
  await api.delete('/projects/remove-member-from-project', {
    data: { projectId, memberUserId },
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}
