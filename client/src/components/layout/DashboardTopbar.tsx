import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import Avatar from '../ui/Avatar'
import { useAuth } from '../../context/useAuth'
import ThemeToggle from '../ui/ThemeToggle'

interface TopbarProps {
  onOpenMenu: () => void
}

function getPageTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard'
  if (pathname === '/projects') return 'Projects'
  if (pathname.startsWith('/projects/')) return 'Project details'
  if (pathname === '/integrations') return 'Integrations'
  if (pathname.startsWith('/invitations')) return 'Invitations'
  return 'Beacon'
}

function DashboardTopbar({ onOpenMenu }: TopbarProps) {
  const location = useLocation()
  const { profile } = useAuth()

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <ThemeToggle />
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 md:hidden"
        >
          <Menu size={19} />
        </button>
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Workspace</p>
          <h1 className="truncate text-sm font-semibold text-slate-800">{getPageTitle(location.pathname)}</h1>
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden min-w-0 text-right sm:block">
          <p className="truncate text-xs font-medium text-slate-700">{profile?.name || 'Beacon workspace'}</p>
          <p className="truncate text-[11px] text-slate-400" title={profile?.email ?? undefined}>{profile?.email}</p>
        </div>
        <Avatar name={profile?.name} email={profile?.email} image={profile?.image} size="sm" />
      </div>
    </header>
  )
}

export default DashboardTopbar
