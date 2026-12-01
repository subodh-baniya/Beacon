import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'

function AppRoutes() {
  const isLoginRoute = window.location.pathname.replace(/\/$/, '') === '/login'
  return isLoginRoute ? <LoginPage /> : <HomePage />
}

export default AppRoutes
