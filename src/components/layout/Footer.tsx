import { TransitionLink } from './RouteTransition'
import { profile } from '../../data/portfolio'
import { Logo } from '../ui/Logo'

export function Footer() {
  return <footer className="site-footer">
    <div className="wrap footer-main">
      <div><TransitionLink to="/" className="footer-brand" aria-label="JEDV — home"><Logo tone="white" /></TransitionLink><h2>Have a project<br />in mind?</h2><a className="text-link" href={`mailto:${profile.email}`}>{profile.email}<span aria-hidden="true">↗</span></a></div>
      <div className="footer-nav">
        <nav aria-label="Footer"><TransitionLink to="/projects">Projects</TransitionLink><TransitionLink to="/experience">Experience & skills</TransitionLink><TransitionLink to="/about">About</TransitionLink><TransitionLink to="/contact">Contact</TransitionLink></nav>
        <div className="social-links">
          <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub <span className="sr-only">(new tab)</span><span aria-hidden="true">↗</span></a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <span className="sr-only">(new tab)</span><span aria-hidden="true">↗</span></a>
          <a href={profile.resume} target="_blank" rel="noopener noreferrer">Résumé <span className="sr-only">(PDF, new tab)</span><span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </div>
    <div className="wrap footer-bottom"><span>© 2026 John Eduard De Villa</span><span>Backend development · data engineering · analytics</span><a href="#main">Back to top <span aria-hidden="true">↑</span></a></div>
  </footer>
}
