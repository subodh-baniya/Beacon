import { useState } from 'react'
import { UserRound, UserRoundMinus } from 'lucide-react'
import type { ProjectMember, ProjectRole } from '../../types/project'
import { getErrorMessage } from '../../services/error.service'
import { removeProjectMember, updateProjectMemberRole } from '../../services/project.service'
import { useToast } from '../../context/useToast'

interface ProjectMembersSectionProps {
  projectId: string
  members: ProjectMember[]
  userId: string
  accessToken: string
  canManage: boolean
  onMembersChange: (members: ProjectMember[]) => void
}

const roleOptions: ProjectRole[] = ['supervisor', 'member']

function ProjectMembersSection({ projectId, members, userId, accessToken, canManage, onMembersChange }: ProjectMembersSectionProps) {
  const [selectedRoles, setSelectedRoles] = useState<Record<string, ProjectRole>>({})
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  async function saveRole(member: ProjectMember): Promise<void> {
    const newRole = selectedRoles[member.memberUserId]
    if (!newRole || newRole === member.role) return
    setBusyMemberId(member.memberUserId)
    setError(null)
    try {
      const updated = await updateProjectMemberRole(projectId, member.memberUserId, newRole, accessToken)
      onMembersChange(members.map((item) => item.memberUserId === updated.memberUserId ? updated : item))
      toast('Member role updated.')
      setSelectedRoles((current) => { const next = { ...current }; delete next[member.memberUserId]; return next })
    } catch (updateError: unknown) {
      const message = getErrorMessage(updateError, 'Could not update this member’s role.')
      setError(message)
      toast(message, 'error')
    } finally {
      setBusyMemberId(null)
    }
  }

  async function removeMember(member: ProjectMember): Promise<void> {
    if (member.memberUserId === userId || member.role === 'owner') return
    if (!window.confirm('Remove this member from the project?')) return
    setBusyMemberId(member.memberUserId)
    setError(null)
    try {
      await removeProjectMember(projectId, member.memberUserId, accessToken)
      onMembersChange(members.filter((item) => item.memberUserId !== member.memberUserId))
      toast('Member removed from the project.')
    } catch (removeError: unknown) {
      const message = getErrorMessage(removeError, 'Could not remove this member.')
      setError(message)
      toast(message, 'error')
    } finally {
      setBusyMemberId(null)
    }
  }

  return <section className="rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
    <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-600"><UserRound size={18} /></span><div><h3 className="font-semibold text-slate-800">Project members</h3><p className="mt-0.5 text-xs text-slate-500">{members.length} {members.length === 1 ? 'member' : 'members'}</p></div></div>
    {error && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-800 sm:px-6">{error}</p>}
    {members.length === 0 ? <p className="px-6 py-8 text-sm text-slate-500">No members were returned for this project.</p> : <ul className="divide-y divide-slate-100">
      {members.map((member) => {
        const isProjectOwner = member.role === 'owner'
        const selectedRole = selectedRoles[member.memberUserId] ?? member.role
        const isBusy = busyMemberId === member.memberUserId
        return <li key={member.memberUserId} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{member.memberUserId === userId ? 'You' : member.name || 'Project member'}</p><p className="mt-0.5 truncate text-xs text-slate-400">{member.email || member.memberUserId}{member.joinedAt ? ` · Joined ${new Date(member.joinedAt).toLocaleDateString()}` : ''}</p></div>
          {canManage && !isProjectOwner ? <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`role-${member.memberUserId}`}>Role for {member.memberUserId}</label>
            <select id={`role-${member.memberUserId}`} value={selectedRole} disabled={isBusy} onChange={(event) => setSelectedRoles((current) => ({ ...current, [member.memberUserId]: event.target.value as ProjectRole }))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium capitalize text-slate-700 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15">
              {roleOptions.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
            {selectedRole !== member.role && <button type="button" disabled={isBusy} onClick={() => void saveRole(member)} className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">{isBusy ? 'Saving…' : 'Save role'}</button>}
            <button type="button" aria-label={`Remove ${member.memberUserId} from project`} disabled={isBusy} onClick={() => void removeMember(member)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"><UserRoundMinus size={16} /></button>
          </div> : <span className="w-fit shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">{member.role}</span>}
        </li>
      })}
    </ul>}
  </section>
}

export default ProjectMembersSection
