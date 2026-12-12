import type { ProjectRole } from './project'

export type InvitationRole = Exclude<ProjectRole, 'owner'>
export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired'

export interface ProjectInvitation {
  id: string
  projectId: string
  email: string
  role: InvitationRole
  invitedBy: string
  status: InvitationStatus
  expiresAt: string
  acceptedAt: string | null
  createdAt: string
  projectName?: string
  inviterName?: string | null
}

export interface CreateInvitationInput {
  projectId: string
  email: string
  role: InvitationRole
}

export interface CreateInvitationResult {
  invitation: ProjectInvitation
  token: string
}
