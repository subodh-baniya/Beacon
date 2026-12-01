import { useEffect, useState } from 'react'
import { ArrowUpRight, FolderKanban, Link2, MailPlus, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getProjects } from '../services/project.service'
import { getErrorMessage } from '../services/error.service'
import type { Project } from '../types/project'

const unavailableMetrics = [
  { label: 'Connected integrations', icon: Link2 },
  { label: 'Pending invitations', icon: MailPlus },
]

function DashboardPage() {
  const { userId } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    void getProjects(userId)
      .then((items) => { if (!cancelled) setProjects(items) })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'Could not load project data.')) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [userId])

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

    <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2">
        <div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Total projects</span><span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><FolderKanban size={18} strokeWidth={1.8} /></span></div>
        <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-800">{error ? '—' : isLoading ? '…' : projects.length}</p>
        <p className="mt-1 text-xs text-slate-400">{error ? 'Could not load project data' : 'Projects owned by your account'}</p>
      </article>
      {unavailableMetrics.map(({ label, icon: Icon }) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">{label}</span>
          <span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon size={18} strokeWidth={1.8} /></span>
        </div>
        <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-800" aria-label={`${label} data unavailable`}>—</p>
        <p className="mt-1 text-xs text-slate-400">Connect an API to load this data</p>
      </article>)}
    </section>

    <section className="rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/2">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h3 className="font-semibold text-slate-800">Your projects</h3>
          <p className="mt-1 text-xs text-slate-500">Projects returned for your account</p>
        </div>
        <Link to="/projects" aria-label="View all projects" className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-emerald-800"><ArrowUpRight size={17} /></Link>
      </div>
      {error ? <p role="alert" className="px-6 py-10 text-center text-sm text-rose-700">{error}</p> : isLoading ? <p role="status" className="px-6 py-10 text-center text-sm text-slate-500">Loading projects…</p> : projects.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center"><span className="grid size-11 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Sparkles size={20} strokeWidth={1.7} /></span><p className="mt-4 text-sm font-medium text-slate-700">No projects yet</p><p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">Create a project to start organizing work in Beacon.</p><Link to="/projects" className="mt-4 text-sm font-semibold text-emerald-800 hover:text-emerald-950">Create a project</Link></div> : <ul className="divide-y divide-slate-100">
        {projects.slice(0, 5).map((project) => <li key={project.id}><Link to={`/projects/${project.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 sm:px-6"><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{project.name}</span><span className="mt-1 block truncate text-xs text-slate-500">{project.description || 'No description provided.'}</span></span><ArrowUpRight size={16} className="shrink-0 text-slate-400" /></Link></li>)}
      </ul>}
    </section>
  </div>
}

export default DashboardPage
