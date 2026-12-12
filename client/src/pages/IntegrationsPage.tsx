import { useEffect, useState } from 'react'
import { ArrowUpRight, Cable } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../services/error.service'
import { getProjects } from '../services/project.service'
import type { Project } from '../types/project'

function IntegrationsPage() {
  const { accessToken } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    void getProjects(accessToken)
      .then((items) => { if (!cancelled) setProjects(items) })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'Could not load project integrations.')) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [accessToken])

  return <div className="space-y-7">
    <section><p className="text-sm font-medium text-emerald-700">Workspace</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Integrations</h2><p className="mt-2 text-sm text-slate-500">Choose a project to manage its Google Drive, Gmail, and Calendar connections.</p></section>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    {isLoading ? <div role="status" className="grid gap-4 md:grid-cols-2"><div className="h-32 animate-pulse rounded-xl bg-white"/><div className="h-32 animate-pulse rounded-xl bg-white"/></div> : projects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><Cable className="mx-auto text-slate-400"/><h3 className="mt-4 font-semibold text-slate-800">No project integrations yet</h3><p className="mt-1 text-sm text-slate-500">Create a project to connect Google services to it.</p><Link to="/projects" className="mt-4 inline-flex text-sm font-semibold text-emerald-800">View projects</Link></div> : <ul className="grid gap-4 md:grid-cols-2">{projects.map((project) => <li key={project.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-semibold text-slate-800">{project.name}</h3><p className="mt-1 line-clamp-2 text-sm text-slate-500">{project.description || 'No description provided.'}</p><Link to={`/projects/${project.id}#integrations`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:text-emerald-950">Manage integrations <ArrowUpRight size={16}/></Link></li>)}</ul>}
  </div>
}

export default IntegrationsPage
