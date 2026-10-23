import { useEffect, useState } from 'react'
import './index.css'

type Profile = { id: string; username: string | null; email: string }
type Workspace = { id: string; name: string; ownerId: string }
type ApiResult<T> = { data: T; message?: string }

const API_BASE = import.meta.env.VITE_API_URL ?? ''

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const request = () => fetch(`${API_BASE}/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  let response = await request()
  if (response.status === 401 && path !== '/auth/refresh' && path !== '/auth/logout') {
    const refreshed = await fetch(`${API_BASE}/api/v1/auth/refresh`, { method: 'POST', credentials: 'include' })
    if (refreshed.ok) response = await request()
  }
  if (!response.ok) throw new Error(response.status === 401 ? 'Sign in to continue.' : 'Could not complete the request.')
  const result = await response.json() as ApiResult<T>
  return result.data
}

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [message, setMessage] = useState('')
  const [serviceStatus, setServiceStatus] = useState<{ drive: boolean; calendar: boolean } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([api<{ profile: Profile; workspace: Workspace }>('/workspace/profile'), api<{ drive: boolean; calendar: boolean }>('/workspace/services')])
      .then(([account, status]) => {
        if (!active) return
        setProfile(account.profile)
        setWorkspace(account.workspace)
        setServiceStatus(status)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load your workspace.')
      })
    return () => { active = false }
  }, [])

  function inviteCollaborator(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!workspace || !inviteEmail.trim()) return
    const workspaceUrl = new URL(`/workspace/${workspace.id}`, window.location.origin).toString()
    const subject = encodeURIComponent(`Join ${workspace.name} on Beacon`)
    const body = encodeURIComponent(`Hi,\n\nJoin me in the ${workspace.name} workspace on Beacon:\n${workspaceUrl}\n`)
    window.location.href = `mailto:${encodeURIComponent(inviteEmail.trim())}?subject=${subject}&body=${body}`
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }) } finally { window.location.assign('/') }
  }

  if (!profile || !workspace) {
    return <main className="page"><header className="topbar"><a className="brand" href="/">Beacon</a></header><section className="welcome"><p className="eyebrow">YOUR WORKSPACE</p><h1>{error || 'Loading your workspace…'}</h1>{error && <a className="button button-primary" href={`${API_BASE}/api/v1/auth/google`}>Continue with Google</a>}</section></main>
  }

  return (
    <main className="page workspace-page">
      <header className="topbar">
        <a className="brand" href="/">Beacon</a>
        <div className="account"><span>{profile.username || profile.email}</span><button className="text-button" onClick={logout}>Sign out</button></div>
      </header>
      <section className="workspace">
        <div className="workspace-heading"><p className="eyebrow">WORKSPACE</p><h1>{workspace.name}</h1></div>
        <nav className="integrations" aria-label="Google services">
          <a className="integration-link" href="https://drive.google.com/" target="_blank" rel="noreferrer">Google Drive <span className={serviceStatus?.drive ? 'health healthy' : 'health'}>{serviceStatus?.drive ? 'Available' : 'Checking'}</span></a>
          <a className="integration-link" href="https://calendar.google.com/" target="_blank" rel="noreferrer">Google Calendar <span className={serviceStatus?.calendar ? 'health healthy' : 'health'}>{serviceStatus?.calendar ? 'Available' : 'Checking'}</span></a>
        </nav>
        <section className="invite-panel">
          <div><h2>Bring someone into your workspace</h2><p className="muted">Send a personal invitation with a direct workspace link.</p></div>
          <form className="invite-form" onSubmit={inviteCollaborator}><label className="sr-only" htmlFor="invite-email">Collaborator email</label><input id="invite-email" type="email" required placeholder="name@example.com" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} /><button className="button button-primary" type="submit">Invite</button></form>
        </section>
        <section className="chat" aria-label="Agent workspace">
          <div className="chat-empty"><h2>What would you like to work on?</h2><p className="muted">Your workspace is ready for you and your collaborators.</p></div>
          <form className="composer" onSubmit={(event) => { event.preventDefault(); setMessage('') }}><input aria-label="Message the agent" placeholder="Chat with your agent…" value={message} onChange={(event) => setMessage(event.target.value)} /><button className="send-button" aria-label="Send message" disabled={!message.trim()}>↑</button></form>
        </section>
      </section>
    </main>
  )
}
