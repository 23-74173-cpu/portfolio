import { useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { certifications, education } from '../data/portfolio'
import { CertificateModal } from '../components/ui/CertificateModal'
import { DitherField } from '../components/ui/DitherField'

type Certificate = (typeof certifications)[number]

export function About() {
  usePageMeta('About & Education — John Eduard De Villa', 'Background, education, engineering approach, and course certificates of John Eduard De Villa.')
  const [activeCertificate, setActiveCertificate] = useState<Certificate | null>(null)
  return <div className="portfolio-page inner-page about-page">
    <header className="page-hero wrap">
      <h1>John Eduard<br /><span className="heading-detail">De Villa.</span></h1>
      <p>I’m an IT student in Nasugbu, Batangas, focused on backend development, data engineering, and analytics.</p>
      <div className="about-hero-accent" aria-hidden="true"><DitherField cells={30} rows={9} /></div>
    </header>
    <section className="about-statement">
      <div className="wrap about-statement-grid">
        <span className="section-index">Approach</span>
        <h2>Understand the data.<br /><span className="heading-detail">Design around its constraints.</span></h2>
        <p>I value clear data models, explicit permissions, and practical trade-offs. Working with health records and farm sensors has made those concerns central to how I build software.</p>
      </div>
    </section>
    <section className="education-section wrap">
      <div className="subsection-heading"><span className="section-index">Education</span><h2>Academic background</h2></div>
      <div className="education-list">{education.map((item) => <article key={item.place}>
        <span>{item.years}</span>
        <div><h3>{item.place}</h3><p>{item.program}</p><small>{item.note}</small></div>
      </article>)}</div>
    </section>
    <section id="credentials" className="credentials-section">
      <div className="wrap">
        <div className="subsection-heading"><span className="section-index">Credentials</span><h2>Courses & certifications</h2></div>
        <ul className="credential-list" role="list">{certifications.map((item) => <li key={item.title}>
          <button type="button" className="credential-link" aria-haspopup="dialog" onClick={() => setActiveCertificate(item)}>
            <img src={item.image} width={item.width} height={item.height} alt="" loading="lazy" decoding="async" />
            <span className="credential-copy"><span className="credential-title">{item.title}</span><span className="credential-issuer">{item.issuer}</span><span className="credential-action">View certificate <span aria-hidden="true">↗</span></span></span>
          </button>
        </li>)}</ul>
        <p className="credential-note">PhilNITS / ITPEC IT Passport Examination: passed in October 2026; certificate pending.</p>
      </div>
    </section>
    <CertificateModal certificate={activeCertificate} onClose={() => setActiveCertificate(null)} />
  </div>
}
