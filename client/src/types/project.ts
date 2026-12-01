export type ProjectRole = 'owner' | 'supervisor' | 'member'

export interface Project {
  id: string
  name: string
  description: string | null
  ownerId: string
}

export interface ProjectMember {
  projectId: string
  memberUserId: string
  role: ProjectRole
}

export interface UpdateProjectMemberRoleInput {
  projectId: string
  memberUserId: string
  newRole: ProjectRole
}

export interface CreateProjectInput {
  name: string
  description: string
}
