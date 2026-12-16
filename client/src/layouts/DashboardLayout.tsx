import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import DashboardSidebar from '../components/layout/DashboardSidebar'
import DashboardTopbar from '../components/layout/DashboardTopbar'
import PageTransition from '../components/ui/PageTransition'

function DashboardLayout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-canvas text-slate-900">
      <DashboardSidebar isOpen={isMobileNavOpen} onClose={() => setIsMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar onOpenMenu={() => setIsMobileNavOpen(true)} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
