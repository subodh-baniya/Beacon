import { Settings2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'

function DashboardTopbar() {
  const location = useLocation()
  const pageTitle = location.pathname === '/dashboard'
    ? 'Overview'
    : location.pathname.startsWith('/projects/') ? 'Project details' : 'Projects'

  return <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8 lg:px-10">
    <div className="flex items-center gap-3">
      <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-800 md:hidden">B</span>
      <h1 className="text-base font-semibold tracking-tight text-slate-800">{pageTitle}</h1>
    </div>
    <div className="flex items-center gap-3">
      <button type="button" aria-label="Settings" title="Settings" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
        <Settings2 size={18} strokeWidth={1.8} />
      </button>
      <div aria-label="User profile placeholder" title="User profile" className="grid size-9 place-items-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-500">U</div>
    </div>
  </header>
}

export default DashboardTopbar
