import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { ChevronRight, FolderKanban, Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'
import { createProject, getProjects } from '../services/project.service'
import { getErrorMessage } from '../services/error.service'
import type { Project } from '../types/project'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import ErrorBanner from '../components/ui/ErrorBanner'
import { Input, Textarea } from '../components/ui/Input'
import { fadeUpItem, staggerContainer } from '../components/ui/motionPresets'
import LoadingState from '../components/ui/LoadingState'
import Modal from '../components/ui/Modal'
import PageHeader from '../components/ui/PageHeader'

function ProjectsPage() {
  const { accessToken, userId } = useAuth()
  const { toast } = useToast()

  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false

    void getProjects(accessToken)
      .then((items) => {
        if (!cancelled) setProjects(items)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(getErrorMessage(loadError, 'Could not load projects.'))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken])

  function openCreateModal(): void {
    setFormError(null)
    setIsCreateOpen(true)
  }

  function closeCreateModal(): void {
    if (isCreating) return
    setIsCreateOpen(false)
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    if (!name.trim() || !description.trim()) {
      setFormError('Enter both a project name and description.')
      return
    }
    if (!accessToken) {
      setFormError('Your session is missing an access token. Please sign in again.')
      return
    }

    setIsCreating(true)
    setFormError(null)
    try {
      const project = await createProject({ name: name.trim(), description: description.trim() }, accessToken)
      setProjects((currentProjects) => [project, ...currentProjects.filter((item) => item.id !== project.id)])
      setName('')
      setDescription('')
      setIsCreateOpen(false)
      toast('Project created successfully.')
    } catch (createError: unknown) {
      const message = getErrorMessage(createError, 'Could not create the project.')
      setFormError(message)
      toast(message, 'error')
    } finally {
      setIsCreating(false)
    }
  }

  const searchTerm = search.trim().toLowerCase()
  const visibleProjects = projects.filter((project) =>
    `${project.name} ${project.description ?? ''}`.toLowerCase().includes(searchTerm),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Browse projects you own or have been invited to join."
        actions={
          <Button onClick={openCreateModal}>
            <Plus size={16} />
            Create project
          </Button>
        }
      />

      {error && (
        <ErrorBanner
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Reload
            </Button>
          }
        />
      )}

      {!isLoading && projects.length > 0 && (
        <label className="relative block max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <span className="sr-only">Search projects</span>
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects"
            className="pl-9"
          />
        </label>
      )}

      {isLoading ? (
        <LoadingState label="Loading projects…" />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to give your team a shared place for its work."
          action={<Button onClick={openCreateModal}>Create your first project</Button>}
        />
      ) : visibleProjects.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching projects"
          description="Try a different search term."
        />
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleProjects.map((project) => (
            <motion.div key={project.id} variants={fadeUpItem} whileHover={{ y: -2, transition: { duration: 0.18 } }}>
              <Link to={`/projects/${project.id}`} className="group block">
              <Card className="flex h-full flex-col p-5 transition-colors group-hover:border-brand-300">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <FolderKanban size={19} strokeWidth={1.8} />
                  </span>
                  <Badge tone="brand" className="capitalize">
                    {project.role ?? 'member'}
                  </Badge>
                </div>

                <h2 className="mt-4 truncate text-sm font-semibold text-slate-800">{project.name}</h2>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
                  {project.description || 'No description provided.'}
                </p>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="min-w-0 truncate" title={project.ownerEmail ?? project.ownerId}>
                    {project.ownerId === userId ? 'Owned by you' : `Owner: ${project.ownerName || project.ownerEmail || 'Unknown'}`}
                  </span>
                  <span className="shrink-0">
                    {project.memberCount ?? '—'} {project.memberCount === 1 ? 'member' : 'members'}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {project.createdAt ? `Created ${new Date(project.createdAt).toLocaleDateString()}` : 'Creation date unavailable'}
                  </span>
                  <ChevronRight size={15} className="text-slate-300 transition-colors group-hover:text-brand-600" />
                </div>
              </Card>
            </Link>
            </motion.div>
          ))}
        </motion.div>
      )}

      {isCreateOpen && (
        <Modal
          title="Create a project"
          description="Give your project a name and a short description."
          onClose={closeCreateModal}
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Project name</span>
              <Input
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Website redesign"
                disabled={isCreating}
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Description</span>
              <Textarea
                required
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What is this project about?"
                disabled={isCreating}
              />
            </label>

            {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="secondary" onClick={closeCreateModal} disabled={isCreating}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isCreating}>
                {isCreating ? 'Creating…' : 'Create project'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default ProjectsPage
