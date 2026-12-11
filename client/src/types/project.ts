export type ProjectRole = 'owner' | 'supervisor' | 'member'

export interface Project {
  id: string
  name: string
  description: string | null
  ownerId: string
  createdAt: string | null
  ownerName?: string | null
  ownerEmail?: string
  role?: ProjectRole
  currentUserRole?: ProjectRole
  memberCount?: number
  integrationCount?: number
}

export interface ProjectMember {
  projectId: string
  memberUserId: string
  role: ProjectRole
  name?: string | null
  email?: string
  joinedAt?: string | null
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
