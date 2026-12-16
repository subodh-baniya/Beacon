import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '../../context/useToast'
import { getErrorMessage } from '../../services/error.service'
import {
  disconnectGitHub,
  getGitHubBranches,
  getGitHubCommits,
  getGitHubConnectUrl,
  getGitHubContributors,
  getGitHubReadme,
  getGitHubRepositories,
  getGitHubRepositoryDetails,
  getGitHubStatus,
  getSelectedGitHubRepositories,
  removeGitHubRepository,
  selectGitHubRepository,
  type GitHubBranch,
  type GitHubCommit,
  type GitHubConnection,
  type GitHubContributor,
  type GitHubReadme,
  type GitHubRepository,
  type GitHubRepositoryDetails,
} from '../../services/integration.service'

interface GitHubProjectToolsProps {
  projectId: string
  accessToken: string
  canManage: boolean
}

function GitHubProjectTools({ projectId, accessToken, canManage }: GitHubProjectToolsProps) {
  const { toast } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const [connection, setConnection] = useState<GitHubConnection | null>(null)
  const [available, setAvailable] = useState<GitHubRepository[]>([])
  const [selected, setSelected] = useState<GitHubRepository[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [details, setDetails] = useState<GitHubRepositoryDetails | null>(null)
  const [commits, setCommits] = useState<GitHubCommit[]>([])
  const [branches, setBranches] = useState<GitHubBranch[]>([])
  const [contributors, setContributors] = useState<GitHubContributor[]>([])
  const [readme, setReadme] = useState<GitHubReadme | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const handledResult = useRef<string | null>(null)

  const load = useCallback(async () => {
    if (!accessToken) return
    setLoading(true)
    setError(null)
    try {
      const status = await getGitHubStatus(projectId, accessToken)
      setConnection(status)
      if (status.status === 'connected') {
        const [repos, selectedRepos] = await Promise.all([
          getGitHubRepositories(projectId, accessToken),
          getSelectedGitHubRepositories(projectId, accessToken),
        ])
        setAvailable(repos)
        setSelected(selectedRepos)
      } else {
        setAvailable([])
        setSelected([])
      }
    } catch (loadError: unknown) {
      const message = getErrorMessage(loadError, 'Could not load GitHub integration.')
      setError(message)
      if (message.toLowerCase().includes('github authorization')) {
        setConnection((current) => current ? { ...current, status: 'reconnect_required' } : current)
      }
    } finally {
      setLoading(false)
    }
  }, [projectId, accessToken])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  useEffect(() => {
    const result = new URLSearchParams(location.search).get('github')
    if (!result) return
    const messages: Record<string, string> = {
      connected: 'GitHub connected to this project.',
      cancelled: 'GitHub authorization was cancelled.',
      invalid_state: 'GitHub authorization expired. Please try again.',
      error: 'GitHub could not be connected. Please try again.',
    }
    if (handledResult.current !== result) {
      handledResult.current = result
      toast(messages[result] ?? 'GitHub authorization returned an unknown result.', result === 'connected' ? 'success' : 'error')
    }
    navigate({ pathname: location.pathname, hash: location.hash }, { replace: true })
  }, [location.hash, location.pathname, location.search, navigate, toast])

  async function connect(): Promise<void> {
    setBusy(true)
    setError(null)
    try { window.location.assign(await getGitHubConnectUrl(projectId, accessToken)) }
    catch (connectError: unknown) { setError(getErrorMessage(connectError, 'Could not start GitHub authorization.')); setBusy(false) }
  }

  async function disconnect(): Promise<void> {
    if (!window.confirm('Disconnect the GitHub account and remove this project’s selected repositories?')) return
    setBusy(true)
    try {
      await disconnectGitHub(projectId, accessToken)
      setConnection({ status: 'not_connected' })
      setSelected([])
      setAvailable([])
      setActive(null)
      toast('GitHub disconnected from this project.')
    } catch (disconnectError: unknown) { setError(getErrorMessage(disconnectError, 'Could not disconnect GitHub.')) }
    finally { setBusy(false) }
  }

  async function addRepository(repository: GitHubRepository): Promise<void> {
    setBusy(true)
    try {
      await selectGitHubRepository(projectId, repository, accessToken)
      setSelected((items) => items.some((item) => item.id === repository.id) ? items : [...items, repository])
      toast(`${repository.full_name} added to the project.`)
    } catch (addError: unknown) { setError(getErrorMessage(addError, 'Could not add this repository.')) }
    finally { setBusy(false) }
  }

  async function removeRepository(repository: GitHubRepository): Promise<void> {
    setBusy(true)
    try {
      await removeGitHubRepository(projectId, String(repository.id), accessToken)
      setSelected((items) => items.filter((item) => item.id !== repository.id))
      if (active === repository.full_name) clearDetails()
      toast(`${repository.full_name} removed from the project.`)
    } catch (removeError: unknown) { setError(getErrorMessage(removeError, 'Could not remove this repository.')) }
    finally { setBusy(false) }
  }

  function clearDetails(): void {
    setActive(null); setDetails(null); setCommits([]); setBranches([]); setContributors([]); setReadme(null)
  }

  async function openRepository(repository: GitHubRepository): Promise<void> {
    setActive(repository.full_name)
    setError(null)
    try {
      const [repo, recentCommits, repoBranches, repoContributors, repoReadme] = await Promise.all([
        getGitHubRepositoryDetails(projectId, repository.full_name, accessToken),
        getGitHubCommits(projectId, repository.full_name, accessToken),
        getGitHubBranches(projectId, repository.full_name, accessToken),
        getGitHubContributors(projectId, repository.full_name, accessToken),
        getGitHubReadme(projectId, repository.full_name, accessToken),
      ])
      setDetails(repo); setCommits(recentCommits); setBranches(repoBranches); setContributors(repoContributors); setReadme(repoReadme)
    } catch (detailError: unknown) { setError(getErrorMessage(detailError, 'Could not load repository details.')) }
  }

  return <div className="mt-5 border-t border-slate-100 pt-4">
    {loading ? <p role="status" className="text-sm text-slate-500">Loading GitHub connection…</p> : <>
      {connection && connection.status !== 'not_connected' ? <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{connection.status === 'reconnect_required' ? 'GitHub authorization needs to be renewed' : <>Connected as <span className="font-semibold text-slate-800">@{connection.login}</span>{connection.name ? ` · ${connection.name}` : ''}</>}</p>
        {canManage && <div className="flex gap-2">{connection.status === 'reconnect_required' && <button type="button" disabled={busy} onClick={() => void connect()} className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">Reconnect</button>}<button type="button" disabled={busy} onClick={() => void disconnect()} className="rounded-lg px-3 py-2 text-sm font-semibold text-error hover:bg-error-bg disabled:opacity-50">Disconnect</button></div>}
      </div> : <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-500">Connect GitHub to choose repositories for this project.</p>{canManage && <button type="button" disabled={busy || !accessToken} onClick={() => void connect()} className="rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">{busy ? 'Opening GitHub…' : 'Connect GitHub'}</button>}</div>}
      {connection?.status === 'connected' && <>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div><h5 className="text-sm font-semibold text-slate-800">Selected repositories</h5>{selected.length ? <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-100">{selected.map((repo) => <li key={repo.id} className="flex items-center justify-between gap-3 px-3 py-3"><button type="button" onClick={() => void openRepository(repo)} className="min-w-0 text-left"><span className="block truncate text-sm font-medium text-brand-600 hover:underline">{repo.full_name}</span><span className="mt-1 block truncate text-xs text-slate-500">{repo.description || 'No description'}</span></button>{canManage && <button type="button" disabled={busy} onClick={() => void removeRepository(repo)} className="shrink-0 rounded px-2 py-1 text-xs font-medium text-error hover:bg-error-bg disabled:opacity-50">Remove</button>}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No repositories selected yet.</p>}</div>
          <div><h5 className="text-sm font-semibold text-slate-800">Available repositories</h5>{available.length ? <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-auto rounded-lg border border-slate-100">{available.filter((repo) => !selected.some((item) => item.id === repo.id)).map((repo) => <li key={repo.id} className="flex items-center justify-between gap-3 px-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{repo.full_name}</p><p className="mt-1 truncate text-xs text-slate-500">{repo.description || 'No description'}</p></div>{canManage && <button type="button" disabled={busy} onClick={() => void addRepository(repo)} className="shrink-0 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Add</button>}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No accessible repositories found.</p>}</div>
        </div>
        {active && <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h5 className="font-semibold text-slate-900">{details?.full_name ?? active}</h5><p className="mt-1 text-sm text-slate-600">{details?.description || 'Repository information'}</p></div><button type="button" onClick={clearDetails} className="text-xs font-semibold text-slate-500 hover:text-slate-800">Close</button></div>
          {details && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span>Default branch: {details.default_branch}</span><span>Primary language: {details.language || 'Not specified'}</span>{details.languages && <span>Languages: {Object.keys(details.languages).join(', ') || 'Not reported'}</span>}<span>Stars: {details.stargazers_count}</span><span>Forks: {details.forks_count}</span></div>}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div><h6 className="text-xs font-bold uppercase tracking-wide text-slate-500">Recent commits</h6><ul className="mt-2 space-y-2">{commits.slice(0, 5).map((commit) => <li key={commit.sha} className="text-xs"><a href={commit.html_url} target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline">{commit.commit.message.split('\n')[0]}</a><span className="mt-0.5 block text-slate-500">{commit.commit.author?.name || 'Contributor'} · {commit.sha.slice(0, 7)}</span></li>)}</ul></div>
            <div><h6 className="text-xs font-bold uppercase tracking-wide text-slate-500">Branches</h6><ul className="mt-2 flex flex-wrap gap-2">{branches.slice(0, 15).map((branch) => <li key={branch.name} className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600">{branch.name}</li>)}</ul><h6 className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">Contributors</h6><ul className="mt-2 flex flex-wrap gap-2">{contributors.slice(0, 10).map((person) => <li key={person.login}><a href={person.html_url} target="_blank" rel="noreferrer" className="text-xs font-medium text-brand-600 hover:underline">{person.login} ({person.contributions})</a></li>)}</ul></div>
          </div>
          <div className="mt-4"><h6 className="text-xs font-bold uppercase tracking-wide text-slate-500">README</h6>{readme ? <div className="mt-2 max-h-72 overflow-auto rounded bg-white p-3"><p className="text-xs text-slate-500"><a href={readme.html_url} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">Open {readme.name} on GitHub</a></p><pre className="mt-2 whitespace-pre-wrap wrap-break-word text-xs leading-5 text-slate-700">{readme.encoding === 'base64' ? decodeURIComponent(escape(window.atob(readme.content.replace(/\n/g, '')))) : readme.content}</pre></div> : <p className="mt-2 text-xs text-slate-500">No README content returned.</p>}</div>
        </div>}
      </>}
      {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
    </>}
  </div>
}

export default GitHubProjectTools
