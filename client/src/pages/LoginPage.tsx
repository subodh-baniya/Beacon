import { useState } from 'react'
import Brand from '../components/common/Brand'
import GoogleMark from '../components/common/GoogleMark'
import { useAuth } from '../context/useAuth'
import { Navigate } from 'react-router-dom'

function LoginPage() {
  const [message, setMessage] = useState<string>('')
  const googleOAuthUrl = import.meta.env.VITE_GOOGLE_OAUTH_URL
  const { error: authError, isAuthenticated, isLoading } = useAuth()

  if (isLoading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500" role="status">Restoring your Beacon session…</div>
  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  function startGoogleLogin(): void {
    if (googleOAuthUrl) {
      window.location.assign(googleOAuthUrl)
      return
    }
    setMessage('Google sign-in is not configured yet.')
  }

  return <main className="login-page">
    <header className="login-header"><Brand /><a href="/" className="back-home">Back to home <span aria-hidden="true">↗</span></a></header>
    <section className="login-layout"><div className="login-aside"><span className="eyebrow"><i /> YOUR WORK, IN GOOD LIGHT</span><h1>Find your<br /><em>way forward.</em></h1><p>Sign in to bring your team’s work into focus.</p><div className="aside-decoration"><span>✳</span><i/><i/><i/></div></div>
      <div className="login-card"><span className="card-kicker">WELCOME TO BEACON</span><h2>Log in to your account</h2><p className="login-description">Use your Google account to continue.</p><button className="google-button" onClick={startGoogleLogin}><GoogleMark />Continue with Google</button>{(authError || message) && <p className="login-message" role="status">{authError || message}</p>}<p className="login-terms">By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</p><div className="card-footer"><span className="secure-icon">✓</span> Secure sign-in with Google</div></div>
    </section><footer className="login-footer"><span>© 2026 Beacon</span><span>Thoughtful work, together.</span></footer>
  </main>
}

export default LoginPage
