import { Link, Navigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, CalendarDays, Cloud, GitBranch, Mail, Sparkles } from 'lucide-react'
import Brand from '../components/common/Brand'
import { useAuth } from '../context/useAuth'

const features = [
  { title: 'Project workspaces', description: 'Keep project information and team members together.', icon: Sparkles },
  { title: 'Google Drive', description: 'Connect shared project folders.', icon: Cloud },
  { title: 'Gmail', description: 'Bring project conversations into context.', icon: Mail },
  { title: 'Google Calendar', description: 'Keep project schedules connected.', icon: CalendarDays },
  { title: 'GitHub', description: 'Connect repositories to your project.', icon: GitBranch },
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
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-6">
        <Brand />
        <Link
          to="/login"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
        >
          Log in
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14 sm:px-6 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <Sparkles size={13} className="text-accent" />
              AI-powered project intelligence
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Good work starts with a clear signal.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-500">
              Beacon brings your projects, team, and connected tools into one calm, organised workspace.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
              >
                Get started
                <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="text-sm font-medium text-slate-500 hover:text-slate-800">
                Sign in with Google
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.08, ease: 'easeOut' }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6"
          >
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Connected workspace</span>
                <span className="rounded-full bg-success-bg px-2 py-0.5 text-[11px] font-medium text-success">Active</span>
              </div>
              <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-800">Final year project</p>
                <p className="mt-1 text-xs text-slate-500">One place for files, conversations, and code.</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {features.slice(1).map(({ title, icon: Icon }) => (
                    <span key={title} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-500">
                      <Icon size={12} />
                      {title}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <section className="mt-16 border-t border-slate-200 pt-10">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">One connected workspace</h2>
          <p className="mt-1 text-sm text-slate-500">Everything your team needs, without the noise.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {features.map(({ title, description, icon: Icon }) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-600">
                  <Icon size={16} />
                </span>
                <h3 className="mt-3 text-sm font-semibold text-slate-800">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-slate-200 px-5 py-5 text-xs text-slate-400 sm:px-6">
        <span>© 2026 Beacon</span>
        <span>Thoughtful work, together.</span>
      </footer>
    </div>
  )
}

export default HomePage
