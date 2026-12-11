import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const productionOrigin = 'https://jedvportfolio.vercel.app'

function setMeta(name: string, content: string, property = false) {
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`
  let meta = document.querySelector<HTMLMetaElement>(selector)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(property ? 'property' : 'name', name)
    document.head.appendChild(meta)
  }
  meta.content = content
}

export function usePageMeta(title: string, description: string, indexable = true) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = title
    setMeta('description', description)
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const openGraphUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]')
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')

    if (indexable) {
      const canonicalLink = canonical ?? document.head.appendChild(document.createElement('link'))
      canonicalLink.rel = 'canonical'
      canonicalLink.href = new URL(normalizedPath, productionOrigin).href
      setMeta('og:url', canonicalLink.href, true)
    } else {
      canonical?.remove()
      openGraphUrl?.remove()
      setMeta('robots', 'noindex, nofollow')
    }
    setMeta('og:title', title, true)
    setMeta('og:description', description, true)
    setMeta('twitter:title', title)
    setMeta('twitter:description', description)

    if (indexable) document.querySelector('meta[name="robots"]')?.remove()
  }, [title, description, pathname, indexable])
}
