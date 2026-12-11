import { BarChart3, Boxes, Cable, LogOut, Mail } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import Brand from '../common/Brand'
import { useAuth } from '../../context/useAuth'
import { useToast } from '../../context/useToast'
import { getErrorMessage } from '../../services/error.service'

const baseLink = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors'

function DashboardSidebar() {
  const { logout, profile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  function handleLogout(): void {
    void logout().then(() => navigate('/login', { replace: true })).catch((error: unknown) => {
      toast(getErrorMessage(error, 'Your browser session could not be closed on the server.'), 'error')
      navigate('/login', { replace: true })
    })
  }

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
      <NavLink to="/invitations" className={({ isActive }) => `${baseLink} whitespace-nowrap ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
        <Mail size={18} strokeWidth={1.8} />Invitations
      </NavLink>
      <NavLink to="/integrations" className={({ isActive }) => `${baseLink} whitespace-nowrap ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
        <Cable size={18} strokeWidth={1.8} />Integrations
      </NavLink>
    </nav>
    <div className="mt-3 border-t border-slate-100 pt-3 md:hidden">
      <button type="button" onClick={handleLogout} className={`${baseLink} w-full text-slate-600 hover:bg-slate-50 hover:text-slate-900`}><LogOut size={17} />Log out</button>
    </div>
    <div className="mt-auto hidden border-t border-slate-100 px-2 pt-5 md:block">
      <div className="mb-3 flex min-w-0 items-center gap-2.5 px-1">
        {profile?.image ? <img src={profile.image} alt="" className="size-8 shrink-0 rounded-full object-cover" /> : <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-900">{profile?.name?.slice(0, 1).toUpperCase() ?? 'B'}</span>}
        <span className="min-w-0 truncate text-xs text-slate-500" title={profile?.email ?? 'Beacon workspace'}>{profile?.name || profile?.email || 'Beacon workspace'}<span className="block truncate text-[11px] text-slate-400">{profile?.email}</span></span>
      </div>
      <button type="button" onClick={handleLogout} className={`${baseLink} w-full text-slate-600 hover:bg-slate-50 hover:text-slate-900`}><LogOut size={17} />Log out</button>
    </div>
  </aside>
}

export default DashboardSidebar
