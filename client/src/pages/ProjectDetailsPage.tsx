import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Cable, FolderKanban, Info, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'
import { getErrorMessage } from '../services/error.service'
import { getProjectMembers, getProjectOverview } from '../services/project.service'
import type { Project, ProjectMember } from '../types/project'
import ProjectMembersSection from '../components/projects/ProjectMembersSection'
import ProjectInvitationsSection from '../components/projects/ProjectInvitationsSection'
import ProjectIntegrationsSection from '../components/projects/ProjectIntegrationsSection'
import Badge from '../components/ui/Badge'
import Card from '../components/ui/Card'
import ErrorBanner from '../components/ui/ErrorBanner'
import LoadingState from '../components/ui/LoadingState'

type ProjectTab = 'overview' | 'team' | 'integrations'

interface TabItem {
  id: ProjectTab
  label: string
  icon: LucideIcon
}

const tabs: TabItem[] = [
  { id: 'overview', label: 'Overview', icon: Info },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'integrations', label: 'Integrations', icon: Cable },
]

function readInitialTab(searchParams: URLSearchParams): ProjectTab {
  const tab = searchParams.get('tab')
  if (tab === 'team' || tab === 'integrations' || tab === 'overview') return tab
  // OAuth callbacks return to this page and belong to the integrations tab.
  if (searchParams.get('google') || searchParams.get('github')) return 'integrations'
  return 'overview'
}

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const { accessToken, userId } = useAuth()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [project, setProject] = useState<Project | null>(null)
  const [members, setMembers] = useState<ProjectMember[]>([])
  const [loadedProjectId, setLoadedProjectId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ProjectTab>(() => readInitialTab(searchParams))
  const handledGoogleResult = useRef<string | null>(null)

  useEffect(() => {
    if (!projectId || !accessToken) return
    let cancelled = false

    void Promise.all([getProjectOverview(projectId, accessToken), getProjectMembers(projectId, accessToken)])
      .then(([projectData, projectMembers]) => {
        if (cancelled) return
        setProject(projectData)
        setMembers(projectMembers)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(getErrorMessage(loadError, 'Could not load project details.'))
      })
      .finally(() => {
        if (!cancelled) setLoadedProjectId(projectId)
      })

    return () => {
      cancelled = true
    }
  }, [projectId, accessToken])

  // Show the result of Google OAuth redirects once, then clean the URL.
  useEffect(() => {
    const googleResult = searchParams.get('google')
    if (!googleResult) return

    const messages: Record<string, string> = {
      connected: 'Google account connected to this project.',
      cancelled: 'Google authorization was cancelled.',
      invalid_state: 'Google authorization expired. Please try again.',
      error: 'Google could not be connected. Please try again.',
    }
    if (handledGoogleResult.current !== googleResult) {
      handledGoogleResult.current = googleResult
      toast(messages[googleResult] ?? 'Google authorization returned an unknown result.', googleResult === 'connected' ? 'success' : 'error')
    }

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('google')
    nextParams.set('tab', 'integrations')
    setSearchParams(nextParams, { replace: true })
  }, [searchParams, setSearchParams, toast])

  const isLoading = loadedProjectId !== projectId
  const currentRole = project?.currentUserRole ?? members.find((member) => member.memberUserId === userId)?.role
  const canManage = currentRole === 'owner'
  const canInvite = currentRole === 'owner' || currentRole === 'supervisor'

  function updateMembers(updatedMembers: ProjectMember[]): void {
    setMembers(updatedMembers)
  }

  function selectTab(tab: ProjectTab): void {
    setActiveTab(tab)
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', tab)
    setSearchParams(nextParams, { replace: true })
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <BackLink />
        <LoadingState label="Loading project…" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <BackLink />
        <ErrorBanner message={error} />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="space-y-6">
        <BackLink />
        <Card className="p-10 text-center">
          <h1 className="text-base font-semibold text-slate-800">Project not found</h1>
          <p className="mt-1 text-sm text-slate-500">This project isn’t available for your account.</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <BackLink />

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <FolderKanban size={22} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                  {project.name}
                </h1>
                {currentRole && (
                  <Badge tone="brand" className="capitalize">
                    {currentRole}
                  </Badge>
                )}
              </div>
              <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {project.description || 'No description provided.'}
              </p>
            </div>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Owner</dt>
            <dd className="mt-1 truncate text-sm text-slate-700" title={project.ownerEmail ?? project.ownerId}>
              {project.ownerId === userId ? 'You' : project.ownerName || project.ownerEmail || 'Project owner'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Members</dt>
            <dd className="mt-1 text-sm text-slate-700">{project.memberCount ?? members.length}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Created</dt>
            <dd className="mt-1 text-sm text-slate-700">
              {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'Date unavailable'}
            </dd>
          </div>
        </dl>
      </Card>

      <div role="tablist" aria-label="Project sections" className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => selectTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === id
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {activeTab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-800">About this project</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
              {project.description || 'No description provided.'}
            </p>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-800">At a glance</h2>
            <ul className="mt-3 space-y-3 text-sm">
              <li className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Your role</span>
                <span className="font-medium capitalize text-slate-800">{currentRole ?? 'Member'}</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Team members</span>
                <span className="font-medium text-slate-800">{members.length}</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Connected services</span>
                <span className="font-medium text-slate-800">{project.integrationCount ?? 0}</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => selectTab('team')}
              className="mt-4 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              View team members
            </button>
          </Card>
        </div>
      )}

      {activeTab === 'team' && (
        <div className="space-y-4">
          <ProjectMembersSection
            projectId={project.id}
            members={members}
            userId={userId ?? ''}
            accessToken={accessToken ?? ''}
            canManage={canManage}
            onMembersChange={updateMembers}
          />
          {canInvite && (
            <ProjectInvitationsSection projectId={project.id} accessToken={accessToken ?? ''} canManage={canInvite} />
          )}
        </div>
      )}

      {activeTab === 'integrations' && (
        <ProjectIntegrationsSection
          projectId={project.id}
          accessToken={accessToken ?? ''}
          canManage={canManage}
          canSend={canInvite}
        />
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function BackLink() {
  return (
    <Link to="/projects" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft size={16} />
      Back to projects
    </Link>
  )
}

export default ProjectDetailsPage
