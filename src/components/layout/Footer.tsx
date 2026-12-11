import { TransitionLink } from '../ui/PageTransition'
import { profile } from '../../data/portfolio'

export function Footer() {
  return <footer className="site-footer">
    <div className="wrap footer-main">
      <div><p className="eyebrow">Built with intent / Nasugbu, Philippines</p><h2>Have a system to make<br />more reliable?</h2><a className="button button-light" href={`mailto:${profile.email}`}>Start a conversation ↗</a></div>
      <div className="footer-nav"><nav aria-label="Footer"><TransitionLink to="/projects">Projects</TransitionLink><TransitionLink to="/experience">Experience & skills</TransitionLink><TransitionLink to="/about">About</TransitionLink><TransitionLink to="/contact">Contact</TransitionLink></nav><div className="social-links"><a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a><a href={profile.resume} target="_blank" rel="noreferrer">Résumé ↗</a></div></div>
    </div>
    <div className="wrap footer-bottom"><span>© 2026 John Eduard De Villa</span><span>Backend development · data engineering · analytics</span><a href="#main">Back to top ↑</a></div>
  </footer>
}
