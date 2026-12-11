import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import { Nav } from './components/layout/Nav'
import { Footer } from './components/layout/Footer'
import { RouteNavigation } from './components/layout/RouteNavigation'
import { RouteTransitionProvider, TransitionLink } from './components/layout/RouteTransition'
import { usePageMeta } from './hooks/usePageMeta'
import { Home } from './pages/Home'
import { Projects } from './pages/Projects'
import { Experience } from './pages/Experience'
import { About } from './pages/About'
import { Contact } from './pages/Contact'

function Layout() {
  return <RouteTransitionProvider>
    <RouteNavigation />
    <a className="skip-link" href="#main">Skip to content</a>
    <Nav />
    <main id="main" tabIndex={-1}><Outlet /></main>
    <Footer />
  </RouteTransitionProvider>
}

function NotFound() {
  usePageMeta('Page not found — John Eduard De Villa', 'The page you requested could not be found.', false)
  return <section className="page-hero wrap portfolio-page not-found-page"><p className="eyebrow">404 / Not found</p><h1>That page isn’t here.</h1><TransitionLink className="button" to="/">Back to home ↗</TransitionLink></section>
}

export default function App() {
  return <BrowserRouter><Routes><Route element={<Layout />}>
    <Route index element={<Home />} />
    <Route path="projects" element={<Projects />} />
    <Route path="experience" element={<Experience />} />
    <Route path="about" element={<About />} />
    <Route path="contact" element={<Contact />} />
    <Route path="*" element={<NotFound />} />
  </Route></Routes></BrowserRouter>
}
