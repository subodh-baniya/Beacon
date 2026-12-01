import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'
import DashboardLayout from '../layouts/DashboardLayout'
import DashboardPage from '../pages/DashboardPage'
import ProjectsPage from '../pages/ProjectsPage'
import ProjectDetailsPage from '../pages/ProjectDetailsPage'
import { AuthProvider } from '../context/AuthProvider'
import { useAuth } from '../context/useAuth'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'

function ProtectedDashboard() {
  const { accessToken, isLoading } = useAuth()
  if (isLoading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500" role="status">Preparing your workspace…</div>
  if (!accessToken) return <Navigate to="/login" replace />
  return <Outlet />
}

function AppRoutes() {
  return <AuthProvider><BrowserRouter>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedDashboard />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter></AuthProvider>
}

export default AppRoutes
