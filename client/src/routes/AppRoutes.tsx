import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'
import DashboardLayout from '../layouts/DashboardLayout'
import DashboardPage from '../pages/DashboardPage'
import ProjectsPage from '../pages/ProjectsPage'
import ProjectDetailsPage from '../pages/ProjectDetailsPage'
import { AuthProvider } from '../context/AuthProvider'
import { ToastProvider } from '../context/ToastProvider'
import { useAuth } from '../context/useAuth'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import InvitationsPage from '../pages/InvitationsPage'
import InvitationAcceptancePage from '../pages/InvitationAcceptancePage'
import IntegrationsPage from '../pages/IntegrationsPage'

function ProtectedDashboard() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500" role="status">Preparing your workspace…</div>
  if (!isAuthenticated) {
    sessionStorage.setItem('beacon.after-login-route', `${location.pathname}${location.search}`)
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

function AppRoutes() {
  return <AuthProvider><BrowserRouter><ToastProvider>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedDashboard />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
          <Route path="/integrations" element={<IntegrationsPage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
          <Route path="/invitations/accept/:invitationId" element={<InvitationAcceptancePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </ToastProvider></BrowserRouter></AuthProvider>
}

export default AppRoutes
