import { useEffect, useState } from 'react'
import { ArrowLeft, Cable } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getProjects, getProjectMembers } from '../services/project.service'
import { getErrorMessage } from '../services/error.service'
import type { Project, ProjectMember } from '../types/project'
import ProjectMembersSection from '../components/projects/ProjectMembersSection'
import ProjectInvitationsSection from '../components/projects/ProjectInvitationsSection'

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const { accessToken, userId } = useAuth()
  const [result, setResult] = useState<{ projectId: string | null; project: Project | null; members: ProjectMember[]; error: string | null }>({ projectId: null, project: null, members: [], error: null })

  useEffect(() => {
    if (!projectId || !userId) return
    let cancelled = false
    void Promise.all([getProjects(userId), getProjectMembers(projectId)])
      .then(([projects, projectMembers]) => {
        if (cancelled) return
        setResult({ projectId, project: projects.find((item) => item.id === projectId) ?? null, members: projectMembers, error: null })
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setResult({ projectId, project: null, members: [], error: getErrorMessage(loadError, 'Could not load project details.') })
      })
    return () => { cancelled = true }
  }, [projectId, userId])

  const isLoading = result.projectId !== projectId
  const project = result.projectId === projectId ? result.project : null
  const members = result.projectId === projectId ? result.members : []
  const error = result.projectId === projectId ? result.error : null
  const currentRole = members.find((member) => member.memberUserId === userId)?.role
  const canManage = currentRole === 'owner'
  const canInvite = currentRole === 'owner' || currentRole === 'supervisor'

  function updateMembers(updatedMembers: ProjectMember[]): void {
    setResult((current) => current.projectId === projectId ? { ...current, members: updatedMembers } : current)
  }

  return <div className="space-y-7">
    <Link to="/projects" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft size={16} />All projects</Link>
    {isLoading ? <div role="status" className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading project…</div> : error ? <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">{error}</div> : !project ? <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center"><h2 className="font-semibold text-slate-800">Project not found</h2><p className="mt-1 text-sm text-slate-500">This project isn’t in the projects returned for your account.</p></div> : <>
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/[0.02] sm:p-8">
        <p className="text-sm font-medium text-emerald-700">Project</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{project.name}</h2>
        <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-600">{project.description || 'No description provided.'}</p>
        {currentRole && <p className="mt-5 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-800">Your role: {currentRole}</p>}
      </section>

      <ProjectMembersSection projectId={project.id} members={members} userId={userId ?? ''} accessToken={accessToken ?? ''} canManage={canManage} onMembersChange={updateMembers} />

      <section className="grid gap-4 lg:grid-cols-2">
        <ProjectInvitationsSection projectId={project.id} accessToken={accessToken ?? ''} canManage={canInvite} />
        <article className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><Cable size={18} /></span><h3 className="font-semibold text-slate-800">Integrations</h3></div><p className="mt-4 text-sm leading-6 text-slate-500">Connected project integrations will appear here in a later stage.</p></article>
      </section>
    </>}
  </div>
}

export default ProjectDetailsPage
