import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ShieldCheck } from 'lucide-react'
import Brand from '../components/common/Brand'
import GoogleMark from '../components/common/GoogleMark'
import { useAuth } from '../context/useAuth'
import ThemeToggle from '../components/ui/ThemeToggle'

function LoginPage() {
  const [message, setMessage] = useState('')
  const googleOAuthUrl = import.meta.env.VITE_GOOGLE_OAUTH_URL
  const { error: authError, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div role="status" className="grid min-h-screen place-items-center bg-canvas text-sm text-slate-500">
        Restoring your Beacon session…
      </div>
    )
  }

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  function startGoogleLogin(): void {
    // The existing OAuth redirect is preserved exactly as it was.
    if (googleOAuthUrl) {
      window.location.assign(googleOAuthUrl)
      return
    }
    setMessage('Google sign-in is not configured yet.')
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-6">
        <Brand />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/" className="text-sm font-medium text-slate-500 hover:text-slate-800">Back to home</Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-2"
        >
          <div className="hidden flex-col justify-between bg-slate-900 p-8 text-white md:flex">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-300">Project intelligence</span>
            <div>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight">
                Your team’s work,
                <br />
                in one clear view.
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                Bring projects, people, and the tools you already use together in Beacon.
              </p>
            </div>
            <p className="text-xs text-slate-500">Projects · People · Google · GitHub</p>
          </div>

          <div className="p-6 sm:p-9">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Welcome to Beacon</p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">Log in to your account</h2>
            <p className="mt-1.5 text-sm text-slate-500">Use your Google account to continue.</p>

            <button
              type="button"
              onClick={startGoogleLogin}
              className="mt-6 flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <GoogleMark className="size-5" />
              Continue with Google
            </button>

            {(authError || message) && (
              <p role="status" className="mt-3 rounded-lg bg-error-bg px-3 py-2 text-sm text-error">
                {authError || message}
              </p>
            )}

            <p className="mt-6 text-xs leading-5 text-slate-400">
              By continuing, you agree to our <a href="#terms" className="underline underline-offset-2 hover:text-slate-600">Terms</a> and{' '}
              <a href="#privacy" className="underline underline-offset-2 hover:text-slate-600">Privacy Policy</a>.
            </p>

            <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
              <ShieldCheck size={15} className="text-brand-500" />
              Secure sign-in with Google
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 text-xs text-slate-400 sm:px-6">
        <span>© 2026 Beacon</span>
        <span>Thoughtful work, together.</span>
      </footer>
    </div>
  )
}

export default LoginPage
