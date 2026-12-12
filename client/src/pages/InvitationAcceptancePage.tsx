import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../services/error.service'
import { acceptInvitation, getInvitationFromToken } from '../services/invitation.service'
import type { ProjectInvitation } from '../types/invitation'
import { useToast } from '../context/useToast'

function InvitationAcceptancePage() {
  const { invitationId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const { accessToken, profile } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [invitation, setInvitation] = useState<ProjectInvitation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAccepting, setIsAccepting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) return
    if (!token) return
    let cancelled = false
    void getInvitationFromToken(token, accessToken)
      .then((result) => {
        if (cancelled) return
        if (result.id !== invitationId) throw new Error('The invitation link does not match this invitation.')
        setInvitation(result)
      })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'This invitation is invalid or expired.')) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [accessToken, invitationId, token])

  const displayedError = error || (!token ? 'This invitation link is missing its security token.' : null)
  const loading = Boolean(token && isLoading)

  async function handleAccept(): Promise<void> {
    if (!accessToken || !invitation) return
    setIsAccepting(true)
    setError(null)
    try {
      await acceptInvitation(invitation.id, token, accessToken)
      toast('You joined the project.')
      navigate(`/projects/${invitation.projectId}`, { replace: true })
    } catch (acceptError: unknown) {
      setError(getErrorMessage(acceptError, 'Could not accept this invitation.'))
    } finally {
      setIsAccepting(false)
    }
  }

  return <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <p className="text-sm font-medium text-emerald-700">Project invitation</p>
    <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Join a project</h2>
    {loading ? <p role="status" className="mt-5 text-sm text-slate-500">Checking invitation…</p> : invitation ? <><p className="mt-4 text-sm leading-6 text-slate-600">This invitation is for <b>{invitation.email}</b> with the <b className="capitalize">{invitation.role}</b> role{profile?.email ? `, signed in as ${profile.email}` : ''}.</p><p className="mt-2 text-xs text-slate-400">Expires {new Date(invitation.expiresAt).toLocaleDateString()}</p><button type="button" disabled={isAccepting} onClick={() => void handleAccept()} className="mt-6 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">{isAccepting ? 'Joining…' : 'Accept invitation'}</button></> : !displayedError ? <p role="status" className="mt-5 text-sm text-slate-500">Preparing invitation…</p> : null}
    {displayedError && <p role="alert" className="mt-5 rounded-lg bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{displayedError}</p>}
  </div>
}

export default InvitationAcceptancePage
