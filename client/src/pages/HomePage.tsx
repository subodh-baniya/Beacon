import Brand from '../components/common/Brand'

function HomePage() {
  return <main className="home-page">
    <header className="site-header"><Brand /><a className="header-login" href="/login">Log in <span aria-hidden="true">↗</span></a></header>
    <section className="home-hero">
      <div className="hero-copy"><span className="eyebrow"><i /> A calmer way to work</span><h1>Good work starts<br />with a <em>clear signal.</em></h1><p>Beacon brings your team’s work into focus, so you can spend less time keeping track and more time moving forward.</p><a className="primary-link" href="/login">Get started <span aria-hidden="true">→</span></a><div className="hero-note"><span className="note-symbol">✳</span><span>One clear place for work that matters.</span></div></div>
      <div className="hero-art" aria-hidden="true"><div className="sun-disc"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="signal-card"><div className="signal-top"><span className="signal-icon">✳</span><span className="signal-status">IN FOCUS</span></div><div className="signal-line line-long"/><div className="signal-line line-short"/><div className="signal-bottom"><span className="signal-dot"/> A little more clarity, every day</div></div><span className="floating-spark spark-one">✳</span><span className="floating-spark spark-two">✦</span><span className="floating-dot"/></div>
    </section>
    <footer className="home-footer"><span>Thoughtful work, together.</span><span>BEACON <i>©</i> 2026</span></footer>
  </main>
}

export default HomePage
