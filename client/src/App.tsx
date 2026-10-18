import { useCallback, useEffect, useState } from 'react'
import './App.css'

type User = { id: number; username: string; email: string }

const authErrors: Record<string, string> = {
  cancelled: 'Sign-in was cancelled. You can try again whenever you’re ready.',
  invalid_response: 'Google sign-in could not be verified. Please try again.',
  email_in_use: 'An account already uses this email. Sign in to that account first.',
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadSession = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/auth/me', { credentials: 'include' })
      if (!response.ok) {
        setUser(null)
        return
      }
      const result = (await response.json()) as { user: User }
      setUser(result.user)
    } catch {
      setError('Beacon could not connect to the sign-in service. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const authError = params.get('auth_error')
    if (authError) {
      setError(authErrors[authError] ?? 'Sign-in could not be completed. Please try again.')
      window.history.replaceState({}, '', window.location.pathname)
    }
    void loadSession()
  }, [loadSession])

  const logout = async () => {
    setError('')
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
      setUser(null)
    } catch {
      setError('Could not sign out right now. Please try again.')
    }
  }

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="Beacon home">
          <span className="brand-mark"><span /></span>
          <span>beacon</span>
        </a>
      </header>

      <section className="auth-card" aria-live="polite">
        <div className="card-orbit orbit-a" />
        <div className="card-orbit orbit-b" />
        <div className="card-content">
          <div className="eyebrow"><span className="status-dot" /> YOUR SPACE, IN FOCUS</div>
          {loading ? (
            <div className="loading-state"><span className="spinner" /> Checking your session…</div>
          ) : user ? (
            <>
              <div className="avatar">{user.username.trim().charAt(0).toUpperCase()}</div>
              <h1>Welcome back,<br /><span>{user.username.split(' ')[0]}.</span></h1>
              <p className="description">You’re signed in and ready to pick up where you left off.</p>
              <div className="account-pill"><span className="account-check">✓</span><span>{user.email}</span></div>
              <button className="secondary-button" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <div className="sparkle" aria-hidden="true">✳</div>
              <h1>Good to have<br /><span>you here.</span></h1>
              <p className="description">Sign in to your Beacon account and bring a little more focus to your day.</p>
              <a className="google-button" href="/api/auth/google">
                <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.69 5.96c4.49-4.14 7.09-10.24 7.09-17.61Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.12.76-4.59l-7.98-6.2A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.84l-7.7-5.96c-2.13 1.43-4.85 2.28-8.2 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48Z"/></svg>
                <span>Continue with Google</span>
                <span className="button-arrow" aria-hidden="true">↗</span>
              </a>
              <div className="divider"><span />SECURE SIGN-IN<span /></div>
              <p className="privacy-note"><span className="lock-icon">⌑</span> Your account stays yours. We never post without permission.</p>
            </>
          )}
          {error && <div className="error-message" role="alert">{error}</div>}
        </div>
        <div className="card-footer"><span>BEACON ACCOUNT</span></div>
      </section>
 </main>
  )
}

export default App
