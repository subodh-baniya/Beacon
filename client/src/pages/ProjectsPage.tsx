import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, FolderKanban, Plus, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { createProject, getProjects } from '../services/project.service'
import { getErrorMessage } from '../services/error.service'
import type { Project } from '../types/project'
import { useToast } from '../context/useToast'

function ProjectsPage() {
  const { accessToken, userId } = useAuth()
  const { toast } = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    void getProjects(accessToken)
      .then((items) => {
        if (cancelled) return
        setProjects(items)
        setError(null)
        setLoadedForUserId(userId)
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setError(getErrorMessage(loadError, 'Could not load projects.'))
        setLoadedForUserId(userId)
      })
    return () => { cancelled = true }
  }, [accessToken, userId])

  const isLoading = loadedForUserId !== userId

  async function handleCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!name.trim() || !description.trim()) {
      setError('Enter both a project name and description.')
      return
    }
    if (!accessToken) {
      setError('Your session is missing an access token. Please sign in again.')
      return
    }
    setIsCreating(true)
    setError(null)
    try {
      const project = await createProject({ name: name.trim(), description: description.trim() }, accessToken)
      setProjects((currentProjects) => [project, ...currentProjects.filter((item) => item.id !== project.id)])
      setError(null)
      setName('')
      setDescription('')
      setIsCreateOpen(false)
      toast('Project created successfully.')
    } catch (createError: unknown) {
      const message = getErrorMessage(createError, 'Could not create the project.')
      setError(message)
      toast(message, 'error')
    } finally {
      setIsCreating(false)
    }
  }

  const visibleProjects = projects.filter((project) => `${project.name} ${project.description ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))

  return <div className="space-y-7">
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-sm font-medium text-emerald-700">Workspace</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Projects</h2>
        <p className="mt-2 text-sm text-slate-500">Browse projects you own or have been invited to join.</p>
      </div>
      <button type="button" onClick={() => { setIsCreateOpen(true); setError(null) }} className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900 sm:self-auto">
        <Plus size={17} />Create project
      </button>
    </section>

    {error && <div role="alert" className="flex items-start justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError(null)}><X size={16} /></button></div>}

    {!isLoading && projects.length > 0 && <label className="relative block max-w-md"><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><span className="sr-only">Search projects</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" /></label>}

    {isLoading ? <div role="status" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><div className="h-52 animate-pulse rounded-xl bg-white"/><div className="h-52 animate-pulse rounded-xl bg-white"/><div className="hidden h-52 animate-pulse rounded-xl bg-white xl:block"/></div> : projects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700"><FolderKanban size={21} /></span>
      <h3 className="mt-4 font-semibold text-slate-800">No projects yet</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">Create a project to give your team a shared place for its work.</p>
      <button type="button" onClick={() => setIsCreateOpen(true)} className="mt-5 text-sm font-semibold text-emerald-800 hover:text-emerald-950">Create your first project</button>
    </div> : visibleProjects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center"><h3 className="font-semibold text-slate-800">No matching projects</h3><p className="mt-1 text-sm text-slate-500">Try a different search term.</p></div> : <section aria-label="Projects" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {visibleProjects.map((project) => <Link key={project.id} to={`/projects/${project.id}`} className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/2 transition-colors hover:border-emerald-300">
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-emerald-50 text-emerald-800"><FolderKanban size={19} strokeWidth={1.8} /></span>
          <ArrowRight size={17} className="mt-1 text-slate-300 transition-colors group-hover:text-emerald-700" />
        </div>
        <h3 className="mt-5 truncate font-semibold text-slate-800">{project.name}</h3>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{project.description || 'No description provided.'}</p>
          <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500"><span className="font-semibold text-slate-700">Owner</span><span className="mt-1 block truncate" title={project.ownerEmail ?? project.ownerId}>{project.ownerId === userId ? 'You' : project.ownerName || project.ownerEmail || 'Project owner'}</span><span className="mt-3 block"><b className="font-semibold text-slate-700">Your role</b> · {project.role ?? 'member'} · {project.memberCount ?? '—'} members</span><span className="mt-2 block">{project.createdAt ? `Created ${new Date(project.createdAt).toLocaleDateString()}` : 'Creation date unavailable'}</span></p>
      </Link>)}
    </section>}

    {isCreateOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isCreating) setIsCreateOpen(false) }}>
      <section role="dialog" aria-modal="true" aria-labelledby="create-project-title" className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div><h3 id="create-project-title" className="text-lg font-semibold text-slate-900">Create a project</h3><p className="mt-1 text-sm text-slate-500">Give your project a name and a short description.</p></div>
          <button type="button" aria-label="Close" disabled={isCreating} onClick={() => setIsCreateOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <form onSubmit={handleCreate} className="mt-6 space-y-5">
          <label className="block text-sm font-medium text-slate-700">Project name<input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" placeholder="e.g. Website redesign" /></label>
          <label className="block text-sm font-medium text-slate-700">Description<textarea required rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 block w-full resize-y rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" placeholder="What is this project about?" /></label>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button type="button" disabled={isCreating} onClick={() => setIsCreateOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={isCreating} className="rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60">{isCreating ? 'Creating…' : 'Create project'}</button>
          </div>
        </form>
      </section>
    </div>}
  </div>
}

export default ProjectsPage
