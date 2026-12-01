import { BarChart3, Boxes, Cable } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Brand from '../common/Brand'

const baseLink = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors'

function DashboardSidebar() {
  return <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white px-4 py-4 md:min-h-screen md:w-64 md:border-b-0 md:border-r md:px-5 md:py-7">
    <div className="px-2"><Brand /></div>
    <div className="mt-9 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Workspace</div>
    <nav aria-label="Main navigation" className="mt-3 flex gap-1 overflow-x-auto md:flex-col">
      <NavLink to="/dashboard" end className={({ isActive }) => `${baseLink} ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
        <BarChart3 size={18} strokeWidth={1.8} />Overview
      </NavLink>
      <NavLink to="/projects" className={({ isActive }) => `${baseLink} whitespace-nowrap ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
        <Boxes size={18} strokeWidth={1.8} />Projects
      </NavLink>
      <span aria-disabled="true" title="Available in a later stage" className={`${baseLink} cursor-not-allowed whitespace-nowrap text-slate-400`}>
        <Cable size={18} strokeWidth={1.8} />Integrations
      </span>
    </nav>
    <div className="mt-auto hidden border-t border-slate-100 px-3 pt-5 text-xs text-slate-400 md:block">Beacon workspace</div>
  </aside>
}

export default DashboardSidebar
