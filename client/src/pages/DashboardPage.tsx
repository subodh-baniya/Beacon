import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Cable, ChevronRight, FolderKanban, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getDashboard, type DashboardData } from '../services/dashboard.service'
import { getErrorMessage } from '../services/error.service'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import ButtonLink from '../components/ui/ButtonLink'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import ErrorBanner from '../components/ui/ErrorBanner'
import LoadingState from '../components/ui/LoadingState'
import PageHeader from '../components/ui/PageHeader'
import { fadeUpItem, staggerContainer } from '../components/ui/motionPresets'

function DashboardPage() {
  const { accessToken, userId, profile } = useAuth()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false

    void getDashboard(accessToken)
      .then((data) => {
        if (!cancelled) setDashboard(data)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(getErrorMessage(loadError, 'Could not load your dashboard.'))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, reloadKey])

  const firstName = profile?.name?.trim().split(' ')[0] || 'there'
  const recentProjects = dashboard?.recentProjects ?? []

  function handleRetry(): void {
    setIsLoading(true)
    setError(null)
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description="A simple view of your projects and connected accounts."
        actions={
          <ButtonLink to="/projects">
            <Plus size={16} />
            New project
          </ButtonLink>
        }
      />

      {error && (
        <ErrorBanner
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              Try again
            </Button>
          }
        />
      )}

      {isLoading ? (
        <LoadingState label="Loading your workspace…" />
      ) : !dashboard ? null : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
          {/* Two real metrics from the dashboard API, plus quick navigation. */}
          <motion.div variants={fadeUpItem} className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total projects</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
                    {dashboard?.totalProjects ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Projects you belong to</p>
                </div>
                <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                  <FolderKanban size={19} strokeWidth={1.8} />
                </span>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">Connected accounts</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
                    {dashboard?.connectedIntegrationCount ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Across your projects</p>
                </div>
                <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                  <Cable size={19} strokeWidth={1.8} />
                </span>
              </div>
            </Card>

            <Card className="p-5">
              <p className="text-sm font-medium text-slate-500">Quick navigation</p>
              <div className="mt-3 space-y-1">
                <Link
                  to="/projects"
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-brand-700"
                >
                  <FolderKanban size={16} />
                  <span className="flex-1">Projects</span>
                  <ChevronRight size={15} className="text-slate-400" />
                </Link>
                <Link
                  to="/integrations"
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-brand-700"
                >
                  <Cable size={16} />
                  <span className="flex-1">Integrations</span>
                  <ChevronRight size={15} className="text-slate-400" />
                </Link>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={fadeUpItem}>
            <Card>
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-sm font-semibold text-slate-800">Recent projects</h2>
                <p className="mt-0.5 text-xs text-slate-500">The projects you worked with most recently.</p>
              </div>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                View all
                <ArrowRight size={14} />
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <div className="p-5 sm:p-6">
                <EmptyState
                  icon={Sparkles}
                  title="No projects yet"
                  description="Create your first project to start working with your team in Beacon."
                  action={
                    <ButtonLink to="/projects" size="sm">
                      Create a project
                    </ButtonLink>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentProjects.map((project) => (
                  <li key={project.id}>
                    <Link
                      to={`/projects/${project.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50 sm:px-6"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                        <FolderKanban size={17} strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{project.name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {project.description || 'No description provided.'}
                        </p>
                      </div>
                      <div className="hidden items-center gap-3 sm:flex">
                        <Badge tone="brand" className="capitalize">
                          {project.role ?? 'member'}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {project.ownerId === userId ? 'You' : project.ownerName || 'Owner'}
                        </span>
                      </div>
                      <ChevronRight size={16} className="shrink-0 text-slate-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            </Card>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}

export default DashboardPage
