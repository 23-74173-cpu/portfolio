import { useEffect, useRef } from 'react'
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Nav, ScrollProgress } from './components/layout/Nav'
import { Footer } from './components/layout/Footer'
import { TransitionProvider, TransitionLink } from './components/ui/PageTransition'
import { usePageMeta } from './hooks/usePageMeta'
import { useReveal } from './hooks/useReveal'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { Home } from './pages/Home'
import { Products } from './pages/Products'
import { Technology } from './pages/Technology'
import { About } from './pages/About'
import { Contact } from './pages/Contact'

function Layout() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  useSmoothScroll()
  useReveal([pathname])
  useEffect(() => { main.current?.focus({ preventScroll: true }) }, [pathname])
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <Nav key={pathname} />
    <ScrollProgress />
    <main id="main" ref={main} tabIndex={-1}><Outlet /></main>
    <Footer />
  </>
}

function NotFound() {
  usePageMeta('Page not found — John Eduard De Villa', 'The page you requested could not be found.')
  return <section className="page-hero wrap"><p className="eyebrow">404 / Not found</p><h1>That page isn’t here.</h1><TransitionLink className="button" to="/">Back to home ↗</TransitionLink></section>
}

export default function App() {
  return <BrowserRouter><TransitionProvider><Routes><Route element={<Layout />}>
    <Route index element={<Home />} />
    <Route path="projects" element={<Products />} />
    <Route path="experience" element={<Technology />} />
    <Route path="about" element={<About />} />
    <Route path="contact" element={<Contact />} />
    <Route path="*" element={<NotFound />} />
  </Route></Routes></TransitionProvider></BrowserRouter>
}
