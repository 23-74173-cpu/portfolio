import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { useRef } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { TransitionLink } from '../components/layout/RouteTransition'
import { profile, projects, skillGroups } from '../data/portfolio'
import { Logo } from '../components/ui/Logo'
import { DitherField } from '../components/ui/DitherField'
import { PixelPortrait } from '../components/ui/PixelPortrait'

export function Home() {
  usePageMeta('John Eduard De Villa — Backend, Data Engineering & Analytics', 'Portfolio of John Eduard De Villa: backend systems, data engineering, analytics, and embedded monitoring projects.')
  const portraitRef = useRef<HTMLImageElement>(null)
  return <div className="portfolio-page home-page">
    <section className="home-hero wrap">
      <div className="hero-copy">
        <p className="eyebrow">{profile.name}</p>
        <h1>Backend systems.<br /><span className="heading-detail">Useful data.</span></h1>
        <p className="hero-lede">I work on backend development, data engineering, and analytics — from relational schemas to offline sensor pipelines.</p>
        <div className="hero-actions">
          <TransitionLink to="/projects" className="button">Selected projects <ArrowUpRight size={16} aria-hidden="true" /></TransitionLink>
          <a href={profile.resume} className="text-link" target="_blank" rel="noopener noreferrer">View résumé <span className="sr-only">(PDF, new tab)</span><span aria-hidden="true">↗</span></a>
        </div>
        <a href="#selected-work" className="scroll-cue"><ArrowDown size={14} aria-hidden="true" /> Jump to selected work</a>
      </div>
      <div className="hero-visual">
        <div className="hero-index"><span className="hero-brand"><Logo /><span className="sr-only">JEDV</span></span><span>Nasugbu / Philippines</span></div>
        <div className="hero-portrait-frame">
          <picture>
            <source srcSet="/PixProfilePic.avif" type="image/avif" />
            <source srcSet="/PixProfilePic.webp" type="image/webp" />
            <img ref={portraitRef} src="/PixProfilePic.png" width={840} height={1118} alt="John Eduard De Villa" fetchPriority="high" />
          </picture>
          <PixelPortrait imageRef={portraitRef} />
        </div>
        <div className="hero-caption"><span>Developer / Analyst</span><span>BSIT · Business Analytics</span></div>
        <div className="hero-dither" aria-hidden="true"><DitherField cells={26} rows={4} /></div>
      </div>
    </section>

    <section className="intro-band wrap"><h2 className="section-index">Approach</h2><p>From the database schema to the sensor at the edge, I care about how the whole system behaves — especially when connectivity is limited or data is sensitive.</p></section>

    <section id="selected-work" className="section-block wrap">
      <div className="section-heading"><h2>Selected <span className="heading-detail">projects.</span></h2><TransitionLink to="/projects" className="text-link">All projects <span aria-hidden="true">↗</span></TransitionLink></div>
      <div className="featured-projects">{projects.slice(0, 3).map((project) => <TransitionLink className="featured-project" to={`/projects#${project.id}`} key={project.id}>
        <div className="featured-title"><span className="section-index">{project.year} · {project.status}</span><h3>{project.title}<ArrowUpRight size={20} aria-hidden="true" /></h3></div>
        <div className="featured-copy"><p>{project.description}</p>{project.role ? <span className="featured-role">{project.role}</span> : null}<span className="project-stack">{project.stack.slice(0, 5).join(' · ')}</span></div>
      </TransitionLink>)}</div>
    </section>

    <section className="specialties-section">
      <div className="wrap specialties-layout">
        <div><h2>Areas of<br /><span className="heading-detail">practice.</span></h2><p className="body-copy">Database design, backend services, and the infrastructure that connects them to useful data.</p><TransitionLink to="/experience" className="text-link">Experience & skills <span aria-hidden="true">↗</span></TransitionLink></div>
        <div className="specialties-list">{skillGroups.slice(0, 4).map((group) => <article key={group.label}><h3>{group.label}</h3><p>{group.items.slice(0, 6).join(' / ')}</p></article>)}</div>
      </div>
    </section>

    <section className="home-education wrap"><h2 className="section-index">Education</h2><p>BS Information Technology<br /><strong>Business Analytics</strong></p><span>Batangas State University – ARASOF Nasugbu · 2023—2027</span><TransitionLink to="/about" className="text-link">More about me <span aria-hidden="true">↗</span></TransitionLink></section>
  </div>
}
