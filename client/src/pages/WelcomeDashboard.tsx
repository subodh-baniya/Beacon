import { startGoogleLogin } from '../lib/api'
import './WelcomeDashboard.css'

export default function WelcomeDashboard() {
  return (
    <main className="welcome-page">
      <header className="welcome-header">
        <a className="brand" href="/">Beacon</a>
      </header>

      <section className="welcome-content">
        <p className="eyebrow">A CLEAR SPACE TO THINK</p>
        <h1>Bring your work and your agent together.</h1>
        <p className="welcome-description">Sign in to open your workspace, invite collaborators, and keep your work in one place.</p>
        <div className="welcome-actions">
          <button className="button button-primary" type="button" onClick={startGoogleLogin}>Continue With Google</button>
          <a className="button" href="/workspace">Open workspace</a>
        </div>
      </section>
    </main>
  )
}
