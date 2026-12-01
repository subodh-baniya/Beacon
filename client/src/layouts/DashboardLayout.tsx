import { Outlet } from 'react-router-dom'
import DashboardSidebar from '../components/layout/DashboardSidebar'
import DashboardTopbar from '../components/layout/DashboardTopbar'

function DashboardLayout() {
  return <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
    <DashboardSidebar />
    <div className="min-w-0 flex-1">
      <DashboardTopbar />
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
        <Outlet />
      </main>
    </div>
  </div>
}

export default DashboardLayout
