import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Cable, ChevronLeft, ChevronRight, FolderKanban, LayoutDashboard, LogOut, X } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import Brand from '../common/Brand'
import Avatar from '../ui/Avatar'
import { useAuth } from '../../context/useAuth'
import { useToast } from '../../context/useToast'
import { getErrorMessage } from '../../services/error.service'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/integrations', label: 'Integrations', icon: Cable },
]

const COLLAPSED_KEY = 'beacon.sidebar-collapsed'

function DashboardSidebar({ isOpen, onClose }: SidebarProps) {
  const { logout, profile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  // Remember the desktop collapse preference between visits.
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === 'true')

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Prevent the page from scrolling behind the mobile navigation drawer.
  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  function toggleCollapsed(): void {
    const nextValue = !isCollapsed
    setIsCollapsed(nextValue)
    localStorage.setItem(COLLAPSED_KEY, String(nextValue))
  }

  async function handleLogout(): Promise<void> {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error: unknown) {
      toast(getErrorMessage(error, 'Your browser session could not be closed on the server.'), 'error')
      navigate('/login', { replace: true })
    }
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.button
            type="button"
            aria-label="Close navigation"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-[transform,width] duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'md:w-20' : 'md:w-64'}`}
      >
        <div className={`flex h-16 items-center border-b border-slate-100 ${isCollapsed ? 'md:justify-center md:px-3' : 'justify-between px-5'}`}>
          <Brand wordmarkClassName={isCollapsed ? 'md:hidden' : ''} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-4">
          <p className={`px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${isCollapsed ? 'md:hidden' : ''}`}>
            Workspace
          </p>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                } ${isCollapsed ? 'md:justify-center' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-lg bg-brand-50"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icon size={18} strokeWidth={1.9} className="relative z-10 shrink-0" />
                  <span className={`relative z-10 ${isCollapsed ? 'md:hidden' : ''}`}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={`border-t border-slate-100 p-3 ${isCollapsed ? 'md:px-2' : ''}`}>
          <div className={`flex items-center gap-3 rounded-lg px-2 py-2 ${isCollapsed ? 'md:justify-center md:px-0' : ''}`}>
            <Avatar name={profile?.name} email={profile?.email} image={profile?.image} size="sm" />
            <div className={`min-w-0 ${isCollapsed ? 'md:hidden' : ''}`}>
              <p className="truncate text-sm font-medium text-slate-800" title={profile?.name ?? undefined}>
                {profile?.name || 'Beacon workspace'}
              </p>
              <p className="truncate text-xs text-slate-500" title={profile?.email ?? undefined}>
                {profile?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            title={isCollapsed ? 'Log out' : undefined}
            className={`mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-error-bg hover:text-error ${
              isCollapsed ? 'md:justify-center' : ''
            }`}
          >
            <LogOut size={17} className="shrink-0" />
            <span className={isCollapsed ? 'md:hidden' : ''}>Log out</span>
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="mt-1 hidden w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600 md:flex"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            <span className={isCollapsed ? 'md:hidden' : ''}>Collapse sidebar</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default DashboardSidebar
