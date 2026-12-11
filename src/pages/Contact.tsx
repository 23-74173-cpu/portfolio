import { ArrowUpRight, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { profile } from '../data/portfolio'

export function Contact() {
  const [copied, setCopied] = useState(false)
  usePageMeta('Contact — John Eduard De Villa', 'Contact John Eduard De Villa about backend development, data engineering, analytics, or software projects.')
  async function copyEmail() {
    try { await navigator.clipboard.writeText(profile.email); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
    catch { window.location.href = `mailto:${profile.email}` }
  }
  return <div className="portfolio-page inner-page contact-page">
    <header className="page-hero wrap"><span className="section-index">CONTACT / 05</span><h1 data-reveal="clip">Let’s talk about<br /><em>what you’re building.</em></h1><p data-reveal="rise">For project inquiries, collaboration, or opportunities in backend development, data engineering, and analytics, send me a note.</p><div className="page-hero-meta"><span>Nasugbu, Philippines</span><span>Replies by email</span><span>Résumé available</span></div></header>
    <section className="contact-content wrap"><div className="contact-primary" data-reveal="rise"><span className="section-index">01 / EMAIL</span><a className="email-address" href={`mailto:${profile.email}`}>{profile.email}<ArrowUpRight aria-hidden="true" /></a><button className="copy-email" type="button" onClick={copyEmail}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy email'}</button><p>Email is the best way to reach me.</p></div>
      <div className="contact-links" data-reveal="rise"><article><span className="section-index">02 / PROFESSIONAL LINKS</span><a href={profile.github} target="_blank" rel="noreferrer"><span><b>GitHub</b><small>@23-74173-cpu</small></span><ArrowUpRight /></a><a href={profile.linkedin} target="_blank" rel="noreferrer"><span><b>LinkedIn</b><small>John Eduard De Villa</small></span><ArrowUpRight /></a><a href={`tel:${profile.phone.replaceAll(' ', '')}`}><span><b>Phone</b><small>{profile.phone}</small></span><ArrowUpRight /></a></article><article><span className="section-index">03 / DOCUMENTS</span><a href={profile.resume} target="_blank" rel="noreferrer"><span><b>Résumé</b><small>Open PDF in a new tab</small></span><ArrowUpRight /></a></article></div>
    </section>
    <section className="contact-note wrap" data-reveal="rise"><span className="section-index">A NOTE</span><p>I’m currently completing my BS in Information Technology, majoring in Business Analytics at Batangas State University – ARASOF Nasugbu.</p></section>
  </div>
}
