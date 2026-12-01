import axios from 'axios'
import api, { type ApiResponse } from './api'
import type { CreateProjectInput, Project, ProjectMember, ProjectRole } from '../types/project'

export async function getProjects(userId: string): Promise<Project[]> {
  try {
    const response = await api.post<ApiResponse<Project[]>>('/projects/get-projects-by-owner-id', { userId })
    return response.data.data ?? []
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return []
    throw error
  }
}

export async function createProject(input: CreateProjectInput, accessToken: string): Promise<Project> {
  const response = await api.post<ApiResponse<Project>>('/projects/create-project', input, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.data.data) throw new Error(response.data.message || 'The project could not be created.')
  return response.data.data
}

export async function getProjectMembers(projectId: string): Promise<ProjectMember[]> {
  try {
    const response = await api.post<ApiResponse<ProjectMember[]>>('/projects/get-project-members', { projectId })
    return response.data.data ?? []
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return []
    throw error
  }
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
