import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Cable, CalendarDays, FolderKanban, GitBranch, HardDrive, Mail } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'
import { getErrorMessage } from '../services/error.service'
import { getProjectOverview, getProjects } from '../services/project.service'
import {
  disconnectGitHub,
  getGitHubConnectUrl,
  getGitHubStatus,
  getGoogleAccounts,
  getGoogleConnectUrl,
  type GitHubConnection,
  type GoogleAccountConnection,
  type GooglePurpose,
} from '../services/integration.service'
import type { Project, ProjectRole } from '../types/project'
import IntegrationCard, { type IntegrationStatus } from '../components/integrations/IntegrationCard'
import Button from '../components/ui/Button'
import ButtonLink from '../components/ui/ButtonLink'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import ErrorBanner from '../components/ui/ErrorBanner'
import LoadingState from '../components/ui/LoadingState'
import PageHeader from '../components/ui/PageHeader'
import { fadeUpItem, staggerContainer } from '../components/ui/motionPresets'
import { Select } from '../components/ui/Input'

interface GoogleService {
  purpose: GooglePurpose
  name: string
  description: string
  icon: LucideIcon
  ownerOnly: boolean
}

const googleServices: GoogleService[] = [
  {
    purpose: 'drive',
    name: 'Google Drive',
    description: 'Connect shared project folders so documents stay organised in Drive.',
    icon: HardDrive,
    ownerOnly: true,
  },
  {
    purpose: 'email',
    name: 'Gmail',
    description: 'Read project conversations and send emails from your connected Gmail account.',
    icon: Mail,
    ownerOnly: false,
  },
  {
    purpose: 'calendar',
    name: 'Google Calendar',
    description: 'Keep project schedules and upcoming deadlines in one calendar view.',
    icon: CalendarDays,
    ownerOnly: false,
  },
]

function findGoogleConnection(accounts: GoogleAccountConnection[], purpose: GooglePurpose): GoogleAccountConnection | null {
  const connected = accounts.find((account) => account.purposes.includes(purpose) && account.status === 'connected')
  return connected ?? accounts.find((account) => account.purposes.includes(purpose)) ?? null
}

function getGoogleStatus(connection: GoogleAccountConnection | null): IntegrationStatus {
  if (connection?.status === 'connected') return 'connected'
  if (connection?.status === 'reconnect_required') return 'reconnect_required'
  return 'not_connected'
}

function IntegrationsPage() {
  const { accessToken } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)

  const [googleAccounts, setGoogleAccounts] = useState<GoogleAccountConnection[]>([])
  const [github, setGithub] = useState<GitHubConnection | null>(null)
  const [githubError, setGithubError] = useState<string | null>(null)
  const [currentRole, setCurrentRole] = useState<ProjectRole | null>(null)
  const [isLoadingIntegrations, setIsLoadingIntegrations] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Load the projects that integrations can be managed for.
  useEffect(() => {
    if (!accessToken) return
    let cancelled = false

    void getProjects(accessToken)
      .then((items) => {
        if (cancelled) return
        setProjects(items)
        setSelectedProjectId((current) => current || items[0]?.id || '')
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(getErrorMessage(loadError, 'Could not load your projects.'))
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProjects(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken])

  // Load the selected project's connection state using the existing APIs.
  useEffect(() => {
    if (!accessToken || !selectedProjectId) return
    const projectId = selectedProjectId
    const token = accessToken
    let cancelled = false

    async function loadIntegrations(): Promise<void> {
      setIsLoadingIntegrations(true)
      setError(null)
      setGithubError(null)

      try {
        const [accounts, overview] = await Promise.all([
          getGoogleAccounts(projectId, token),
          getProjectOverview(projectId, token),
        ])
        if (cancelled) return
        setGoogleAccounts(accounts)
        setCurrentRole(overview.currentUserRole ?? overview.role ?? 'member')
      } catch (loadError: unknown) {
        if (!cancelled) setError(getErrorMessage(loadError, 'Could not load integration status.'))
      }

      try {
        const githubStatus = await getGitHubStatus(projectId, token)
        if (!cancelled) setGithub(githubStatus)
      } catch {
        if (!cancelled) {
          setGithub(null)
          setGithubError('GitHub connection status is unavailable right now.')
        }
      }

      if (!cancelled) setIsLoadingIntegrations(false)
    }

    void loadIntegrations()
    return () => {
      cancelled = true
    }
  }, [selectedProjectId, accessToken, reloadKey])

  const isOwner = currentRole === 'owner'
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null
  const githubStatus: IntegrationStatus =
    github?.status === 'connected'
      ? 'connected'
      : github?.status === 'reconnect_required'
        ? 'reconnect_required'
        : 'not_connected'

  function openProjectIntegrations(): void {
    if (!selectedProjectId) return
    navigate(`/projects/${selectedProjectId}?tab=integrations`)
  }

  async function connectGoogle(purpose: GooglePurpose): Promise<void> {
    if (!accessToken || !selectedProjectId) return
    setBusyId(purpose)
    try {
      const url = await getGoogleConnectUrl(selectedProjectId, purpose, accessToken)
      // Preserve the existing Google OAuth redirect flow.
      window.location.assign(url)
    } catch (connectError: unknown) {
      const message = getErrorMessage(connectError, 'Could not start Google authorization.')
      setError(message)
      toast(message, 'error')
      setBusyId(null)
    }
  }

  async function connectGitHub(): Promise<void> {
    if (!accessToken || !selectedProjectId) return
    setBusyId('github')
    try {
      const url = await getGitHubConnectUrl(selectedProjectId, accessToken)
      window.location.assign(url)
    } catch (connectError: unknown) {
      const message = getErrorMessage(connectError, 'Could not start GitHub authorization.')
      setError(message)
      toast(message, 'error')
      setBusyId(null)
    }
  }

  async function handleDisconnectGitHub(): Promise<void> {
    if (!accessToken || !selectedProjectId) return
    if (!window.confirm('Disconnect GitHub and remove this project’s selected repositories?')) return

    setBusyId('github')
    try {
      await disconnectGitHub(selectedProjectId, accessToken)
      setGithub({ status: 'not_connected' })
      toast('GitHub disconnected from this project.')
    } catch (disconnectError: unknown) {
      const message = getErrorMessage(disconnectError, 'Could not disconnect GitHub.')
      setError(message)
      toast(message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Integrations"
        description="Connect the accounts your project works with. Connections belong to a project, so choose one to get started."
      />

      {error && (
        <ErrorBanner
          message={error}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsLoadingIntegrations(true)
                setReloadKey((value) => value + 1)
              }}
            >
              Try again
            </Button>
          }
        />
      )}

      {isLoadingProjects ? (
        <LoadingState label="Loading projects…" />
      ) : projects.length === 0 ? (
        error ? null : (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Create a project first, then connect Google Drive, Gmail, Google Calendar, or GitHub."
            action={
              <ButtonLink to="/projects" size="sm">
                Go to projects
              </ButtonLink>
            }
          />
        )
      ) : (
        <>
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="block w-full sm:max-w-sm">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Project</span>
                <Select
                  value={selectedProjectId}
                  onChange={(event) => {
                    setIsLoadingIntegrations(true)
                    setSelectedProjectId(event.target.value)
                  }}
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </Select>
              </label>

              {selectedProject && (
                <p className="text-xs text-slate-500">
                  Your role: <span className="font-medium capitalize text-slate-700">{currentRole ?? 'member'}</span>
                </p>
              )}
            </div>
          </Card>

          {isLoadingIntegrations ? (
            <LoadingState label="Checking connection status…" />
          ) : (
            <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2">
              {googleServices.map(({ purpose, name, description, icon, ownerOnly }) => {
                const connection = findGoogleConnection(googleAccounts, purpose)
                const status = getGoogleStatus(connection)
                const canConnect = ownerOnly ? isOwner : Boolean(currentRole)

                let note = 'Uses your own Google account for this project.'
                if (purpose === 'drive') {
                  note = ownerOnly && !isOwner
                    ? 'Only the project owner can connect Google Drive.'
                    : 'Folders are attached from the project workspace.'
                }

                return (
                  <motion.div key={purpose} variants={fadeUpItem} whileHover={{ y: -2, transition: { duration: 0.18 } }}>
                    <IntegrationCard
                      name={name}
                      description={description}
                      icon={icon}
                      status={status}
                      accountLabel={connection?.email ? `Account: ${connection.email}` : null}
                      note={note}
                      actions={
                        <>
                          {status === 'connected' && (
                            <Button variant="secondary" size="sm" onClick={openProjectIntegrations}>
                              Manage
                            </Button>
                          )}
                          {status !== 'connected' && (
                            <Button
                              size="sm"
                              isLoading={busyId === purpose}
                              disabled={!canConnect}
                              onClick={() => void connectGoogle(purpose)}
                            >
                              {status === 'reconnect_required' ? 'Reconnect' : 'Connect'}
                            </Button>
                          )}
                        </>
                      }
                    />
                  </motion.div>
                )
              })}

              <motion.div variants={fadeUpItem} whileHover={{ y: -2, transition: { duration: 0.18 } }}>
                <IntegrationCard
                name="GitHub"
                description="Connect repositories and keep project code information close to your team."
                icon={GitBranch}
                status={githubStatus}
                accountLabel={github?.login ? `Account: @${github.login}${github.name ? ` (${github.name})` : ''}` : null}
                note={
                  githubError
                    ? githubError
                    : isOwner
                      ? 'Repositories are selected from the project workspace.'
                      : 'Only the project owner can connect GitHub.'
                }
                actions={
                  <>
                    {githubStatus === 'connected' && (
                      <Button variant="secondary" size="sm" onClick={openProjectIntegrations}>
                        Manage
                      </Button>
                    )}
                    {githubStatus !== 'connected' && (
                      <Button
                        size="sm"
                        isLoading={busyId === 'github'}
                        disabled={!isOwner}
                        onClick={() => void connectGitHub()}
                      >
                        {githubStatus === 'reconnect_required' ? 'Reconnect' : 'Connect'}
                      </Button>
                    )}
                    {githubStatus === 'connected' && isOwner && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="text-error hover:border-red-200 hover:bg-error-bg"
                        isLoading={busyId === 'github'}
                        onClick={() => void handleDisconnectGitHub()}
                      >
                        Disconnect
                      </Button>
                    )}
                  </>
                }
              />
              </motion.div>
            </motion.div>
          )}

          <p className="flex items-start gap-2 text-xs leading-5 text-slate-400">
            <Cable size={14} className="mt-0.5 shrink-0" />
            Google connections are stored per project by the existing backend. Disconnecting Google accounts is not
            supported yet, so those connections can only be reconnected or managed from the project workspace.
          </p>
        </>
      )}
    </div>
  )
}

export default IntegrationsPage
