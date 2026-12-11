import { useEffect, useState } from 'react'
import { ArrowUpRight, FolderKanban, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getDashboard, type DashboardData } from '../services/dashboard.service'
import { getErrorMessage } from '../services/error.service'
import type { Project } from '../types/project'

function DashboardPage() {
  const { accessToken, userId } = useAuth()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    void getDashboard(accessToken)
      .then((data) => { if (!cancelled) setDashboard(data) })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'Could not load project data.')) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [accessToken])

  const projects: Project[] = dashboard?.recentProjects ?? []

  return <div className="space-y-8">
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-sm font-medium text-emerald-700">Your workspace</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Good to see you</h2>
        <p className="mt-2 text-sm text-slate-500">A clear view of what’s happening across Beacon.</p>
      </div>
      <Link to="/projects" className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900 sm:self-auto">
        <Plus size={17} />Create project
      </Link>
    </section>

    <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2">
        <div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Total projects</span><span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><FolderKanban size={18} strokeWidth={1.8} /></span></div>
        <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-800">{error ? '—' : isLoading ? '…' : dashboard?.totalProjects ?? 0}</p>
        <p className="mt-1 text-xs text-slate-400">{error ? 'Could not load project data' : 'Projects you belong to'}</p>
      </article>
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2"><span className="text-sm font-medium text-slate-500">Pending invitations</span><p className="mt-5 text-3xl font-semibold tracking-tight text-slate-800">{error ? '—' : isLoading ? '…' : dashboard?.pendingInvitationCount ?? 0}</p><p className="mt-1 text-xs text-slate-400">Invitations sent to your account</p></article>
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2"><span className="text-sm font-medium text-slate-500">Connected integrations</span><p className="mt-5 text-3xl font-semibold tracking-tight text-slate-800">{error ? '—' : isLoading ? '…' : dashboard?.connectedIntegrationCount ?? 0}</p><p className="mt-1 text-xs text-slate-400">Across your project memberships</p></article>
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2"><p className="text-sm font-medium text-slate-500">Quick actions</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-3"><Link to="/projects" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:text-emerald-950">View projects <ArrowUpRight size={16} /></Link>{projects[0] && <Link to={`/projects/${projects[0].id}#integrations`} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:text-emerald-950">Manage integrations <ArrowUpRight size={16} /></Link>}</div></article>
    </section>

    <section className="rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/2">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h3 className="font-semibold text-slate-800">Your projects</h3>
          <p className="mt-1 text-xs text-slate-500">Open a project to see its members, invitations, and integrations</p>
        </div>
        <Link to="/projects" aria-label="View all projects" className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-emerald-800"><ArrowUpRight size={17} /></Link>
      </div>
      {error ? <p role="alert" className="px-6 py-10 text-center text-sm text-rose-700">{error}</p> : isLoading ? <div role="status" className="space-y-px"><div className="h-16 animate-pulse bg-slate-50"/><div className="h-16 animate-pulse bg-white"/><div className="h-16 animate-pulse bg-slate-50"/></div> : projects.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><span className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Sparkles size={20} strokeWidth={1.7} /></span><p className="mt-4 text-sm font-medium text-slate-700">No projects yet</p><p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">Create a project to start organizing work in Beacon.</p><Link to="/projects" className="mt-4 text-sm font-semibold text-emerald-800 hover:text-emerald-950">Create a project</Link></div> : <ul className="divide-y divide-slate-100">
        {projects.map((project) => <li key={project.id}><Link to={`/projects/${project.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 sm:px-6"><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{project.name}</span><span className="mt-1 block truncate text-xs text-slate-500">{project.description || 'No description provided.'}</span><span className="mt-1 block truncate text-[11px] text-slate-400">Owner · {project.ownerId === userId ? 'You' : project.ownerName || project.ownerEmail || 'Project owner'} · Your role · {project.role} · {project.memberCount} members</span></span><ArrowUpRight size={16} className="shrink-0 text-slate-400" /></Link></li>)}
      </ul>}
    </section>
  </div>
}

export default DashboardPage
