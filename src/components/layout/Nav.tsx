import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { TransitionLink } from './RouteTransition'
import { Menu, X } from 'lucide-react'
import { Logo } from '../ui/Logo'

const links = [
  { to: '/projects', label: 'Projects' },
  { to: '/experience', label: 'Experience & skills' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export function Nav() {
  const { pathname, key } = useLocation()
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === key
  // Reset the disclosure on any history entry change without remounting the brand.
  if (openAt !== null && openAt !== key) setOpenAt(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpenAt(null); toggle.current?.focus() }
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [open])
  return <header className="site-nav" onBlur={(event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpenAt(null)
  }}>
    <div className="nav-inner wrap">
      <TransitionLink to="/" className="wordmark" onClick={() => setOpenAt(null)}>
        <span className="sr-only">JEDV — John Eduard De Villa, home</span>
        <Logo className="wordmark-mark" />
        <small>Developer portfolio</small>
      </TransitionLink>
      <button ref={toggle} className="nav-toggle" type="button" aria-expanded={open} aria-controls="primary-navigation" aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpenAt(open ? null : key)}>
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav id="primary-navigation" className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Primary">
        {links.map((item) => <TransitionLink key={item.to} to={item.to} aria-current={pathname === item.to ? 'page' : undefined} onClick={() => setOpenAt(null)}>{item.label}</TransitionLink>)}
      </nav>
      <TransitionLink to="/contact" className="nav-cta">Get in touch <span aria-hidden="true">↗</span></TransitionLink>
    </div>
  </header>
}
