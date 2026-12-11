import { useEffect, useState, type FormEvent } from 'react'
import { MailPlus, RotateCw, X } from 'lucide-react'
import type { InvitationRole, ProjectInvitation } from '../../types/invitation'
import { createProjectInvitation, getProjectInvitations, revokeProjectInvitation } from '../../services/invitation.service'
import { getErrorMessage } from '../../services/error.service'
import { useToast } from '../../context/useToast'

interface ProjectInvitationsSectionProps {
  projectId: string
  accessToken: string
  canManage: boolean
}

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

function ProjectInvitationsSection({ projectId, accessToken, canManage }: ProjectInvitationsSectionProps) {
  const [invitations, setInvitations] = useState<ProjectInvitation[]>([])
  const [loadedForProjectId, setLoadedForProjectId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<InvitationRole>('member')
  const [isSending, setIsSending] = useState(false)
  const [busyInvitationId, setBusyInvitationId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    let cancelled = false
    void getProjectInvitations(projectId, accessToken)
      .then((data) => {
        if (!cancelled) {
          setInvitations(data)
          setError(null)
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(getErrorMessage(loadError, 'Could not load invitations.'))
      })
      .finally(() => {
        if (!cancelled) setLoadedForProjectId(projectId)
      })
    return () => { cancelled = true }
  }, [projectId, accessToken])

  const isLoading = loadedForProjectId !== projectId

  async function refreshInvitations(): Promise<void> {
    setLoadedForProjectId(null)
    try {
      setInvitations(await getProjectInvitations(projectId, accessToken))
      setError(null)
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, 'Could not load invitations.'))
    } finally {
      setLoadedForProjectId(projectId)
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setIsSending(true)
    try {
      const result = await createProjectInvitation({ projectId, email: email.trim(), role }, accessToken)
      setInvitations((current) => [result.invitation, ...current.filter((item) => item.id !== result.invitation.id)])
      setEmail('')
      setNotice('Invitation sent.')
      toast('Invitation sent.')
    } catch (inviteError: unknown) {
      const message = getErrorMessage(inviteError, 'Could not send the invitation.')
      setError(message)
      toast(message, 'error')
    } finally {
      setIsSending(false)
    }
  }

  async function revoke(invitation: ProjectInvitation): Promise<void> {
    if (!window.confirm(`Revoke the invitation sent to ${invitation.email}?`)) return
    setBusyInvitationId(invitation.id)
    setError(null)
    setNotice(null)
    try {
      await revokeProjectInvitation(invitation.id, accessToken)
      setInvitations((current) => current.filter((item) => item.id !== invitation.id))
      setNotice(`Invitation for ${invitation.email} was revoked.`)
      toast(`Invitation for ${invitation.email} was revoked.`)
    } catch (revokeError: unknown) {
      const message = getErrorMessage(revokeError, 'Could not revoke this invitation.')
      setError(message)
      toast(message, 'error')
    } finally {
      setBusyInvitationId(null)
    }
  }

  const pending = invitations.filter((invitation) => invitation.status === 'pending')
  const accepted = invitations.filter((invitation) => invitation.status === 'accepted')
  const revoked = invitations.filter((invitation) => invitation.status === 'revoked')
  const expired = invitations.filter((invitation) => invitation.status === 'expired')

  return <section className="rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
    <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-600"><MailPlus size={18} /></span><div><h3 className="font-semibold text-slate-800">Invitations</h3><p className="mt-0.5 text-xs text-slate-500">Manage project access invitations</p></div><button type="button" onClick={() => void refreshInvitations()} aria-label="Refresh invitations" className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700"><RotateCw size={16} /></button></div>
    {error && <div role="alert" className="mx-5 mt-4 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800 sm:mx-6"><span>{error}</span><button type="button" aria-label="Dismiss error" onClick={() => setError(null)}><X size={15} /></button></div>}
    {notice && <p role="status" className="mx-5 mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 sm:mx-6">{notice}</p>}

    {canManage && <form onSubmit={handleInvite} className="grid gap-3 border-b border-slate-100 p-5 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:items-end sm:px-6">
      <label className="block text-xs font-semibold text-slate-600">Email address<input required type="email" maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teammate@example.com" className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" /></label>
      <label className="block text-xs font-semibold text-slate-600">Role<select value={role} onChange={(event) => setRole(event.target.value as InvitationRole)} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal capitalize text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"><option value="member">Member</option><option value="supervisor">Supervisor</option></select></label>
      <button type="submit" disabled={isSending} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60"><MailPlus size={16} />{isSending ? 'Sending…' : 'Send invite'}</button>
      <p className="text-xs text-slate-400 sm:col-span-3">The backend currently allows invitations for member and supervisor roles.</p>
    </form>}

    {isLoading ? <p role="status" className="px-6 py-8 text-sm text-slate-500">Loading invitations…</p> : <div className="divide-y divide-slate-100">
      <div className="px-5 py-4 sm:px-6"><h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pending <span className="ml-1 text-slate-400">{pending.length}</span></h4>
        {pending.length === 0 ? <p className="mt-3 text-sm text-slate-400">No pending invitations.</p> : <ul className="mt-3 divide-y divide-slate-100">{pending.map((invitation) => <li key={invitation.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{invitation.email}</p><p className="mt-1 text-xs text-slate-500"><span className="capitalize">{invitation.role}</span> · Sent {formatDate(invitation.createdAt)} · Expires {formatDate(invitation.expiresAt)}</p></div>{canManage && <button type="button" disabled={busyInvitationId === invitation.id} onClick={() => void revoke(invitation)} className="self-start rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 sm:self-auto">{busyInvitationId === invitation.id ? 'Revoking…' : 'Revoke'}</button>}</li>)}</ul>}
      </div>
      <div className="px-5 py-4 sm:px-6"><h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Accepted <span className="ml-1 text-slate-400">{accepted.length}</span></h4>
        {accepted.length === 0 ? <p className="mt-3 text-sm text-slate-400">No accepted invitations.</p> : <ul className="mt-3 divide-y divide-slate-100">{accepted.map((invitation) => <li key={invitation.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{invitation.email}</p><p className="mt-1 text-xs text-slate-500"><span className="capitalize">{invitation.role}</span>{invitation.acceptedAt ? ` · Accepted ${formatDate(invitation.acceptedAt)}` : ''}</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-800">Accepted</span></li>)}</ul>}
      </div>
      <div className="px-5 py-4 sm:px-6"><h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Revoked <span className="ml-1 text-slate-400">{revoked.length}</span></h4>
        {revoked.length === 0 ? <p className="mt-3 text-sm text-slate-400">No revoked invitations.</p> : <ul className="mt-3 divide-y divide-slate-100">{revoked.map((invitation) => <li key={invitation.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-700">{invitation.email}</p><p className="mt-1 text-xs text-slate-500"><span className="capitalize">{invitation.role}</span> · Sent {formatDate(invitation.createdAt)} · Expires {formatDate(invitation.expiresAt)}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Revoked</span></li>)}</ul>}
      </div>
      <div className="px-5 py-4 sm:px-6"><h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Expired <span className="ml-1 text-slate-400">{expired.length}</span></h4>
        {expired.length === 0 ? <p className="mt-3 text-sm text-slate-400">No expired invitations.</p> : <ul className="mt-3 divide-y divide-slate-100">{expired.map((invitation) => <li key={invitation.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-700">{invitation.email}</p><p className="mt-1 text-xs text-slate-500"><span className="capitalize">{invitation.role}</span> · Expired {formatDate(invitation.expiresAt)}</p></div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">Expired</span></li>)}</ul>}
      </div>
    </div>}
  </section>
}

export default ProjectInvitationsSection
