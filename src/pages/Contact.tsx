import { ArrowUpRight, Copy, Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { profile } from '../data/portfolio'

export function Contact() {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const resetTimer = useRef<number | undefined>(undefined)
  const copyAttempt = useRef(0)
  useEffect(() => () => {
    window.clearTimeout(resetTimer.current)
    copyAttempt.current += 1
  }, [])
  usePageMeta('Contact — John Eduard De Villa', 'Contact John Eduard De Villa about backend development, data engineering, analytics, or software projects.')
  async function copyEmail() {
    const attempt = ++copyAttempt.current
    window.clearTimeout(resetTimer.current)
    try {
      await navigator.clipboard.writeText(profile.email)
      if (attempt !== copyAttempt.current) return
      setCopyStatus('copied')
      resetTimer.current = window.setTimeout(() => setCopyStatus('idle'), 2000)
    } catch {
      if (attempt === copyAttempt.current) setCopyStatus('failed')
    }
  }
  return <div className="portfolio-page inner-page contact-page">
    <header className="page-hero wrap">
      <h1>Get in <span className="heading-detail">touch.</span></h1>
      <p>For project inquiries or opportunities in backend development, data engineering, and analytics, email me.</p>
    </header>
    <section className="contact-content wrap">
      <div className="contact-primary">
        <h2 className="section-index">Email</h2>
        <a className="email-address" href={`mailto:${profile.email}`}>{profile.email}<ArrowUpRight aria-hidden="true" /></a>
        <button className="copy-email" type="button" onClick={copyEmail}>
          {copyStatus === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}Copy email
        </button>
        <p className="copy-status" role="status">{copyStatus === 'copied' ? 'Email copied.' : copyStatus === 'failed' ? 'Copy unavailable. Select the email or use the email link.' : ''}</p>
      </div>
      <div className="contact-links">
        <article>
          <h2 className="section-index">Professional links</h2>
          <a href={profile.github} target="_blank" rel="noopener noreferrer"><span><b>GitHub</b><small>@23-74173-cpu · opens in a new tab</small></span><ArrowUpRight aria-hidden="true" /></a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer"><span><b>LinkedIn</b><small>John Eduard De Villa · opens in a new tab</small></span><ArrowUpRight aria-hidden="true" /></a>
          <a href={`tel:${profile.phone.replaceAll(' ', '')}`}><span><b>Phone</b><small>{profile.phone}</small></span><ArrowUpRight aria-hidden="true" /></a>
        </article>
        <article>
          <h2 className="section-index">Documents</h2>
          <a href={profile.resume} target="_blank" rel="noopener noreferrer"><span><b>Résumé</b><small>Open PDF in a new tab</small></span><ArrowUpRight aria-hidden="true" /></a>
        </article>
      </div>
    </section>
    <section className="contact-note wrap"><span className="section-index">Currently</span><p>I’m completing my BS in Information Technology, majoring in Business Analytics at Batangas State University – ARASOF Nasugbu.</p></section>
  </div>
}
