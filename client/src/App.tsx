import { useEffect, useState } from 'react'
import WelcomeDashboard from './pages/WelcomeDashboard'
import WorkspaceDashboard from './pages/WorkspaceDashboard'
import './index.css'

export default function App() {
  const [pathname, setPathname] = useState(window.location.pathname)

  useEffect(() => {
    const syncPath = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  if (pathname.startsWith('/workspace')) return <WorkspaceDashboard />
  return <WelcomeDashboard />
}
