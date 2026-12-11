import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { TransitionLink } from '../ui/PageTransition'
import { LogoMark } from '../ui/Logo'

const links = [
  { to: '/projects', label: 'Projects' },
  { to: '/experience', label: 'Experience & skills' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export function Nav() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() }
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [open])
  return <header className="site-nav">
    <div className="nav-inner wrap">
      <TransitionLink to="/" className="wordmark" aria-label="John Eduard De Villa, home"><LogoMark size={32} className="wordmark-mark" /><span className="wordmark-copy"><span>JEDV</span><small>Portfolio / 2026</small></span></TransitionLink>
      <nav id="primary-navigation" className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Primary">
        {links.map((item) => <TransitionLink key={item.to} to={item.to} aria-current={pathname === item.to ? 'page' : undefined} onClick={() => setOpen(false)}>{item.label}</TransitionLink>)}
      </nav>
      <TransitionLink to="/contact" className="nav-cta">Let’s talk <span aria-hidden="true">↗</span></TransitionLink>
      <button ref={toggle} className="nav-toggle" type="button" aria-expanded={open} aria-controls="primary-navigation" aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </div>
  </header>
}

export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`
    }
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])
  return <div className="scroll-progress" ref={ref} aria-hidden="true" />
}
