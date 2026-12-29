import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, CalendarDays, GraduationCap, Shirt, UsersRound } from 'lucide-react'
import { Link, Route, Routes } from 'react-router-dom'

function WelcomePage() {
  const reduceMotion = useReducedMotion()

  return (
    <main className="welcome-shell">
      <nav className="topbar" aria-label="Main navigation">
        <Link className="brand" to="/" aria-label="CEIT Major Hub home">
          <span className="brand-mark"><GraduationCap size={21} aria-hidden="true" /></span>
          <span>CEIT <span className="brand-muted">Major Hub</span></span>
        </Link>
        <a className="nav-link" href="#community">Our community</a>
        <Link className="button button-small" to="/login">Sign in <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </nav>

      <section className="hero" aria-labelledby="hero-title">
        <motion.div
          className="hero-copy"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          <p className="eyebrow"><span className="eyebrow-dot" /> Pathein Technological University</p>
          <h1 id="hero-title">A home for the<br /><span>CEIT community.</span></h1>
          <p className="hero-description">Stay connected with your major. Find announcements, join shirt campaigns, and take part in student design competitions.</p>
          <div className="hero-actions">
            <Link className="button" to="/login">Open your hub <ArrowUpRight size={17} aria-hidden="true" /></Link>
            <a className="text-link" href="#community">Explore the community</a>
          </div>
          <div className="hero-note"><span className="avatar-stack" aria-hidden="true"><i>C</i><i>E</i><i>I</i></span><span>Built for the people who make CEIT</span></div>
        </motion.div>

        <motion.div
          className="hero-art"
          aria-label="Illustration of a graduation cap and orbiting technology shapes"
          initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.08 }}
        >
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-spark spark-one">✳</div><div className="art-spark spark-two">✦</div>
          <div className="art-cap"><div className="cap-top" /><div className="cap-base" /><div className="cap-tassel" /></div>
          <div className="art-chip"><span>CEIT</span><b>01</b><div className="chip-lines" /></div>
          <div className="art-pill"><span className="status-dot" /> Connected</div>
          <div className="art-caption"><span>LEARN · BUILD · BELONG</span><b>One major. Many possibilities.</b></div>
        </motion.div>
      </section>

      <section className="community-section" id="community" aria-labelledby="community-title">
        <div className="section-heading"><div><p className="eyebrow">Everything in one place</p><h2 id="community-title">Your major, moving together.</h2></div><p>Useful tools for the moments and projects we share as a community.</p></div>
        <div className="feature-grid">
          <article className="feature-card feature-blue"><div className="feature-icon"><CalendarDays size={20} /></div><h3>Major updates</h3><p>Keep up with important announcements, activities, and dates from your major.</p><span className="feature-index">01 / COMMUNITY</span></article>
          <article className="feature-card feature-gold"><div className="feature-icon"><Shirt size={20} /></div><h3>Shirt campaigns</h3><p>Choose your preferred shirt options and follow each campaign in one place.</p><span className="feature-index">02 / CAMPAIGNS</span></article>
          <article className="feature-card feature-green"><div className="feature-icon"><UsersRound size={20} /></div><h3>Student creativity</h3><p>Share designs, explore the gallery, and vote when a competition is open.</p><span className="feature-index">03 / COMPETITIONS</span></article>
        </div>
      </section>
      <footer><span>CEIT Major Hub</span><span>Pathein Technological University</span><span>Made for our community <span className="footer-heart">✳</span></span></footer>
    </main>
  )
}

function LoginPlaceholder() {
  return <main className="placeholder-page"><Link className="brand" to="/"><span className="brand-mark"><GraduationCap size={21} /></span><span>CEIT <span className="brand-muted">Major Hub</span></span></Link><section><p className="eyebrow">Member access</p><h1>Sign in is coming next.</h1><p>Authentication will be connected to Supabase Auth in the authentication milestone.</p><Link className="button" to="/">Back to the welcome page</Link></section></main>
}

export default function App() {
  return <Routes><Route path="/" element={<WelcomePage />} /><Route path="/login" element={<LoginPlaceholder />} /><Route path="*" element={<WelcomePage />} /></Routes>
}
