import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getProjectOverview, getProjectMembers } from '../services/project.service'
import { getErrorMessage } from '../services/error.service'
import type { Project, ProjectMember } from '../types/project'
import ProjectMembersSection from '../components/projects/ProjectMembersSection'
import ProjectInvitationsSection from '../components/projects/ProjectInvitationsSection'
import ProjectIntegrationsSection from '../components/projects/ProjectIntegrationsSection'

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const { accessToken, userId } = useAuth()
  const [result, setResult] = useState<{ projectId: string | null; project: Project | null; members: ProjectMember[]; error: string | null }>({ projectId: null, project: null, members: [], error: null })

  useEffect(() => {
    if (!projectId || !userId) return
    let cancelled = false
    if (!accessToken) return
    void Promise.all([getProjectOverview(projectId, accessToken), getProjectMembers(projectId, accessToken)])
      .then(([project, projectMembers]) => {
        if (cancelled) return
        setResult({ projectId, project, members: projectMembers, error: null })
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setResult({ projectId, project: null, members: [], error: getErrorMessage(loadError, 'Could not load project details.') })
      })
    return () => { cancelled = true }
  }, [projectId, userId, accessToken])

  const isLoading = result.projectId !== projectId
  const project = result.projectId === projectId ? result.project : null
  const members = result.projectId === projectId ? result.members : []
  const error = result.projectId === projectId ? result.error : null
  const currentRole = project?.currentUserRole ?? members.find((member) => member.memberUserId === userId)?.role
  const canManage = currentRole === 'owner'
  const canInvite = currentRole === 'owner' || currentRole === 'supervisor'

  function updateMembers(updatedMembers: ProjectMember[]): void {
    setResult((current) => current.projectId === projectId ? { ...current, members: updatedMembers } : current)
  }

  return <div className="space-y-7">
    <Link to="/projects" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft size={16} />All projects</Link>
    {isLoading ? <div role="status" className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading project…</div> : error ? <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">{error}</div> : !project ? <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center"><h2 className="font-semibold text-slate-800">Project not found</h2><p className="mt-1 text-sm text-slate-500">This project isn’t in the projects returned for your account.</p></div> : <>
      <nav aria-label="Project sections" className="flex flex-wrap gap-2 border-b border-slate-200 pb-4 text-sm">{[['Overview', '#overview'], ['Members', '#members'], ['Invitations', '#invitations'], ['Integrations', '#integrations']].map(([label, href]) => <a key={href} href={href} className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-white hover:text-slate-900">{label}</a>)}</nav>
      <section id="overview" className="scroll-mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/2 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-medium text-emerald-700">Project overview</p>{currentRole && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-800">Your role: {currentRole}</span>}</div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{project.name}</h2>
        <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-600">{project.description || 'No description provided.'}</p>
        <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4"><div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Owner</dt><dd className="mt-1 truncate text-sm font-medium text-slate-700" title={project.ownerEmail ?? project.ownerId}>{project.ownerId === userId ? 'You' : project.ownerName || project.ownerEmail || 'Project owner'}</dd></div><div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Members</dt><dd className="mt-1 text-sm text-slate-600">{project.memberCount ?? members.length}</dd></div><div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Integrations</dt><dd className="mt-1 text-sm text-slate-600">{project.integrationCount ?? 0}</dd></div><div><dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Created</dt><dd className="mt-1 text-sm text-slate-500">{project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'Date unavailable'}</dd></div></dl>
      </section>

      <div id="members" className="scroll-mt-8"><h3 className="mb-4 text-lg font-semibold text-slate-900">People</h3>
      <ProjectMembersSection projectId={project.id} members={members} userId={userId ?? ''} accessToken={accessToken ?? ''} canManage={canManage} onMembersChange={updateMembers} />
      </div>

      <div id="invitations" className="scroll-mt-8"><h3 className="mb-4 text-lg font-semibold text-slate-900">Invitations</h3><ProjectInvitationsSection projectId={project.id} accessToken={accessToken ?? ''} canManage={canInvite} /></div>
      <ProjectIntegrationsSection projectId={project.id} accessToken={accessToken ?? ''} canManage={canManage} canSend={canInvite} />
    </>}
  </div>
}

export default ProjectDetailsPage
