import { Link, Navigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Cloud,
  FolderKanban,
  GitBranch,
  Mail,
  ScanSearch,
} from 'lucide-react'
import Brand from '../components/common/Brand'
import { useAuth } from '../context/useAuth'
import ThemeToggle from '../components/ui/ThemeToggle'

const integrations = [
  { title: 'Google Drive', detail: 'Files and shared folders', icon: Cloud },
  { title: 'Gmail', detail: 'Project conversations', icon: Mail },
  { title: 'Google Calendar', detail: 'Schedules and milestones', icon: CalendarDays },
  { title: 'GitHub', detail: 'Repositories and code', icon: GitBranch },
]

function HomePage() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div role="status" className="grid min-h-screen place-items-center bg-canvas text-sm text-slate-500">
        Restoring your Beacon session…
      </div>
    )
  }

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between border-b border-slate-200 px-5 sm:px-8 lg:px-12">
        <Brand />
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          <Link
            to="/login"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-600 px-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 sm:px-4"
          >
            Log in <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 sm:px-8 lg:px-12">
        <section className="grid flex-1 items-center gap-12 py-14 sm:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-xl"
          >
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
              <span className="size-1.5 rounded-full bg-brand-600" />
              A calmer way to work together
            </div>
            <h1 className="mt-6 max-w-lg text-[2.7rem] font-semibold leading-[1.08] tracking-[-0.045em] text-slate-900 sm:text-6xl">
              Bring your project work into focus.
            </h1>
            <p className="mt-6 max-w-[30rem] text-base leading-7 text-slate-500 sm:text-lg sm:leading-8">
              Beacon gives every project a clear home for the people, files, conversations, and tools that move it forward.
            </p>
            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link
                to="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-700 focus-visible:outline-brand-600"
              >
                Get started <ArrowRight size={16} />
              </Link>
              <span className="text-sm text-slate-500">Already using Beacon?</span>
              <Link to="/login" className="-ml-2 text-sm font-semibold text-slate-800 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-brand-600">
                Sign in
              </Link>
            </div>
            <div className="mt-12 flex items-center gap-3 border-t border-slate-200 pt-5 text-sm text-slate-500">
              <span className="grid size-8 place-items-center rounded-lg border border-slate-200 bg-surface text-slate-600">
                <FolderKanban size={16} />
              </span>
              <span>One connected workspace for every project.</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
            className="relative mx-auto w-full max-w-[600px]"
          >
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-[0_18px_55px_-36px_rgba(15,23,42,0.36)]">
              <div className="flex h-12 items-center justify-between border-b border-slate-200 px-4 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-6 place-items-center rounded-md bg-brand-50 text-brand-600"><FolderKanban size={13} /></span>
                  <span className="text-xs font-semibold text-slate-800">Your workspace</span>
                </div>
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span className="size-1.5 rounded-full bg-success" /> Organized by project
                </span>
              </div>

              <div className="grid min-h-[320px] sm:min-h-[360px] sm:grid-cols-[148px_1fr]">
                <aside className="hidden border-r border-slate-200 bg-slate-50/70 p-3 sm:block">
                  <p className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Workspace</p>
                  <div className="flex items-center gap-2 rounded-md bg-brand-50 px-2 py-2 text-xs font-semibold text-brand-700">
                    <FolderKanban size={14} /> Projects
                  </div>
                  <div className="mt-1 flex items-center gap-2 rounded-md px-2 py-2 text-xs text-slate-500">
                    <ScanSearch size={14} /> Integrations
                  </div>
                  <div className="mt-6 border-t border-slate-200 pt-3">
                    <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Connected tools</p>
                    {integrations.map(({ title, icon: Icon }) => (
                      <div key={title} className="mt-2 flex items-center gap-2 px-2 text-[11px] text-slate-500">
                        <Icon size={13} /> {title}
                      </div>
                    ))}
                  </div>
                </aside>

                <div className="p-4 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-400">PROJECT WORKSPACE</p>
                      <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">Everything in its place</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">The context your team needs, together.</p>
                    </div>
                  </div>

                  <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                    {integrations.map(({ title, detail, icon: Icon }) => (
                      <div key={title} className="flex items-center gap-3 py-3.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-surface text-slate-500"><Icon size={15} strokeWidth={1.8} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-800">{title}</p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">{detail}</p>
                        </div>
                        <span className="hidden items-center gap-1 text-[10px] font-medium text-slate-400 sm:flex"><Check size={12} /> Available</span>
                        <ChevronRight size={15} className="shrink-0 text-slate-400" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Connect the tools your team already uses</span>
                    <ArrowRight size={14} />
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-3 left-6 right-6 -z-10 h-10 rounded-2xl bg-slate-200/50 blur-xl" />
          </motion.div>
        </section>

        <section className="border-t border-slate-200 py-6 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:py-7">
          <div className="mb-4 sm:mb-0">
            <p className="text-xs font-semibold text-slate-800">Made for connected project work</p>
            <p className="mt-1 text-xs text-slate-500">Keep the tools and context around your work easy to find.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {integrations.map(({ title, icon: Icon }) => (
              <span key={title} className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
                <Icon size={14} className="text-slate-400" /> {title}
              </span>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 text-[11px] text-slate-400 sm:px-8 lg:px-12">
          <span>© 2026 Beacon</span>
          <span>Thoughtful work, together.</span>
        </div>
      </footer>
    </div>
  )
}

export default HomePage
