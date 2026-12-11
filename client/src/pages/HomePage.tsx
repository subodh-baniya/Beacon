import Brand from '../components/common/Brand'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function HomePage() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500" role="status">Restoring your Beacon session…</div>
  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  return <main className="home-page">
    <header className="site-header"><Brand /><Link className="header-login" to="/login">Log in <span aria-hidden="true">↗</span></Link></header>
    <section className="home-hero">
      <div className="hero-copy"><span className="eyebrow"><i /> AI-POWERED PROJECT INTELLIGENCE</span><h1>Good work starts<br />with a <em>clear signal.</em></h1><p>Beacon connects your project work and the tools around it, then helps your team find the context and next steps that move work forward.</p><Link className="primary-link" to="/login">Get started <span aria-hidden="true">→</span></Link><div className="hero-note"><span className="note-symbol">✳</span><span>Projects, conversations, and decisions in one clear view.</span></div></div>
      <div className="hero-art" aria-hidden="true"><div className="sun-disc"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="signal-card"><div className="signal-top"><span className="signal-icon">✳</span><span className="signal-status">IN FOCUS</span></div><div className="signal-line line-long"/><div className="signal-line line-short"/><div className="signal-bottom"><span className="signal-dot"/> A little more clarity, every day</div></div><span className="floating-spark spark-one">✳</span><span className="floating-spark spark-two">✦</span><span className="floating-dot"/></div>
    </section>
    <section className="feature-section" aria-labelledby="feature-title">
      <div className="feature-heading"><span className="eyebrow"><i /> ONE CONNECTED WORKSPACE</span><h2 id="feature-title">Your project context, all in one place.</h2><p>Bring the tools your team already uses into a shared view of project work.</p></div>
      <div className="feature-grid">
        {[
          ['Project collaboration', 'Keep project spaces and team access organized.'],
          ['Google Drive', 'Connect shared folders to project resources.'],
          ['Gmail', 'Bring project conversations into context.'],
          ['Google Calendar', 'Keep project schedules connected.'],
          ['GitHub', 'Connect code and project activity as support becomes available.'],
          ['AI project intelligence', 'Make it easier to find signals, decisions, and useful context.'],
        ].map(([title, description]) => <article key={title} className="feature-card"><span className="feature-mark" aria-hidden="true">✳</span><h3>{title}</h3><p>{description}</p></article>)}
      </div>
    </section>
    <footer className="home-footer"><span>Thoughtful work, together.</span><span>BEACON <i>©</i> 2026</span></footer>
  </main>
}

export default HomePage
