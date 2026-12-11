import { useEffect, useState } from 'react'
import { MailCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../services/error.service'
import { getMyInvitations } from '../services/invitation.service'
import type { ProjectInvitation } from '../types/invitation'

type InvitationFilter = 'all' | 'pending' | 'accepted' | 'revoked' | 'expired'

function InvitationsPage() {
  const { accessToken } = useAuth()
  const [filter, setFilter] = useState<InvitationFilter>('all')
  const [invitations, setInvitations] = useState<ProjectInvitation[]>([])
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const requestKey = `${accessToken ?? ''}:${filter}`

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    void getMyInvitations(accessToken, filter === 'all' ? undefined : filter)
      .then((items) => { if (!cancelled) { setInvitations(items); setError(null) } })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'Could not load your invitations.')) })
      .finally(() => { if (!cancelled) setLoadedKey(requestKey) })
    return () => { cancelled = true }
  }, [accessToken, filter, requestKey])

  const isLoading = loadedKey !== requestKey

  return <div className="space-y-7">
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm font-medium text-emerald-700">Workspace</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Invitations</h2><p className="mt-2 text-sm text-slate-500">Project invitations addressed to your account.</p></div>
      <label className="text-sm font-medium text-slate-600">Filter status<select value={filter} onChange={(event) => setFilter(event.target.value as InvitationFilter)} className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="all">All invitations</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="revoked">Revoked</option><option value="expired">Expired</option></select></label>
    </section>
    {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
    {isLoading ? <div role="status" className="space-y-3"><div className="h-24 animate-pulse rounded-xl bg-white"/><div className="h-24 animate-pulse rounded-xl bg-white"/></div> : invitations.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700"><MailCheck size={21}/></span><h3 className="mt-4 font-semibold text-slate-800">No invitations found</h3><p className="mt-1 text-sm text-slate-500">Invitations sent to your account will appear here.</p></div> : <ul className="space-y-3">{invitations.map((invitation) => <li key={invitation.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-800">{invitation.projectName || 'Project invitation'}</h3><p className="mt-1 text-sm text-slate-500">Invited as {invitation.role} · {invitation.inviterName ? `Invited by ${invitation.inviterName}` : `Invited by ${invitation.invitedBy}`}</p><p className="mt-1 text-xs text-slate-400">Expires {new Date(invitation.expiresAt).toLocaleDateString()}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">{invitation.status}</span></div>{invitation.status === 'accepted' && <Link to={`/projects/${invitation.projectId}`} className="mt-4 inline-flex text-sm font-semibold text-emerald-800 hover:text-emerald-950">Open project</Link>}</li>)}</ul>}
  </div>
}

export default InvitationsPage
