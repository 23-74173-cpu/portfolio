import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { usePageMeta } from '../hooks/usePageMeta'
import { TransitionLink } from '../components/ui/PageTransition'
import { profile, projects, skillGroups } from '../data/portfolio'

export function Home() {
  usePageMeta('John Eduard De Villa — Backend, Data Engineering & Analytics', 'Portfolio of John Eduard De Villa: backend systems, data engineering, analytics, and embedded monitoring projects.')
  return <div className="portfolio-page home-page">
    <section className="home-hero wrap">
      <div className="hero-copy" data-reveal="rise">
        <p className="eyebrow"><span className="availability-dot" /> Developer / Analyst · Nasugbu, Philippines</p>
        <h1>I build systems<br />that<em className="headline-italic">make sense</em><br />of complexity.</h1>
        <p className="hero-lede">Backend development, data engineering, and analytics — grounded in careful database design and useful software.</p>
        <div className="hero-actions"><TransitionLink to="/projects" className="button">Explore selected work <ArrowUpRight size={16} /></TransitionLink><a href={profile.resume} className="text-link" target="_blank" rel="noreferrer">View résumé ↗</a></div>
        <a href="#selected-work" className="scroll-cue"><ArrowDown size={14} /> Scroll to explore</a>
      </div>
      <div className="hero-visual" data-reveal="clip">
        <div className="hero-index">JEDV <span>· 23°55′ N / 120°38′ E</span></div>
        <picture>
          <source srcSet="/PixProfilePic.avif" type="image/avif" />
          <source srcSet="/PixProfilePic.webp" type="image/webp" />
          <img src="/PixProfilePic.png" alt="Monochrome portrait of John Eduard De Villa" fetchPriority="high" />
        </picture>
        <div className="hero-caption"><span>Independent developer</span><span>Est. 2023 / Philippines</span></div>
      </div>
      <div className="hero-side-note" aria-hidden="true">DESIGN SYSTEMS · DATA PIPELINES · FIELD SOFTWARE</div>
    </section>

    <section className="intro-band wrap" aria-label="Introduction"><span className="section-index">01 / PERSPECTIVE</span><p data-reveal="rise">From the database schema to the sensor at the edge, I care about how the whole system behaves — especially when connectivity is limited, data is sensitive, or the workflow is easy to get wrong.</p><span className="intro-mark" aria-hidden="true">✳</span></section>

    <section id="selected-work" className="section-block wrap">
      <div className="section-heading" data-reveal="rise"><div><span className="section-index">02 / SELECTED WORK</span><h2>Systems with<br /><em>something at stake.</em></h2></div><TransitionLink to="/projects" className="text-link">All projects ↗</TransitionLink></div>
      <div className="featured-projects" data-reveal="stagger">{projects.slice(0, 3).map((project, index) => <TransitionLink className={`featured-project project-${project.id}`} to={`/projects#${project.id}`} key={project.id}>
        <div className="project-art"><span className="project-number">0{index + 1} / {project.year}</span><div className="flow-visual">{project.visual.map((node, i) => <span key={node}>{node}{i < project.visual.length - 1 && <i aria-hidden="true">→</i>}</span>)}</div><span className="art-caption">{project.status}</span></div>
        <div className="featured-copy"><p className="eyebrow">{project.type}</p><h3>{project.title}<ArrowUpRight size={20} /></h3><p>{project.description}</p><span className="project-stack">{project.stack.slice(0, 5).join(' · ')}</span></div>
      </TransitionLink>)}</div>
    </section>

    <section className="specialties-section" data-reveal="rise"><div className="wrap specialties-layout"><div><span className="section-index">03 / PRACTICE</span><h2>Engineering<br />from the <em>inside out.</em></h2><p className="body-copy">I like to understand the data and constraints first, then choose a structure that stays understandable as the system grows.</p><TransitionLink to="/experience" className="text-link">Explore experience & skills ↗</TransitionLink></div><div className="specialties-list" data-reveal="stagger">{skillGroups.slice(0, 4).map((group, index) => <article key={group.label}><span>0{index + 1}</span><div><h3>{group.label}</h3><p>{group.items.slice(0, 6).join(' / ')}</p></div></article>)}</div></div></section>

    <section className="home-education wrap" data-reveal="rise"><span className="section-index">04 / CURRENTLY</span><p>BS Information Technology<br /><strong>Business Analytics</strong></p><span>Batangas State University – ARASOF Nasugbu · 2023—2027</span><TransitionLink to="/about" className="text-link">More about me ↗</TransitionLink></section>
    <section className="closing-cta wrap" data-reveal="stagger"><p className="eyebrow">Open to thoughtful collaboration</p><h2>Let’s make the<br /><em>important parts</em> work.</h2><div><TransitionLink to="/contact" className="button">Get in touch <ArrowUpRight size={16} /></TransitionLink><span>Backend · data · analytics</span></div></section>
  </div>
}
