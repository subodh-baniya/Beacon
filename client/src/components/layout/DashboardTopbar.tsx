import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

function DashboardTopbar() {
  const location = useLocation()
  const { profile } = useAuth()
  const pageTitle = location.pathname === '/dashboard'
    ? 'Overview'
    : location.pathname.startsWith('/projects/') ? 'Project details' : 'Projects'

  return <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8 lg:px-10">
    <div className="flex items-center gap-3">
      <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-800 md:hidden">B</span>
      <h1 className="text-base font-semibold tracking-tight text-slate-800">{pageTitle}</h1>
    </div>
    <div className="hidden max-w-56 truncate text-xs text-slate-500 sm:block" title={profile?.email}>{profile?.email ?? 'Beacon workspace'}</div>
  </header>
}

export default DashboardTopbar
