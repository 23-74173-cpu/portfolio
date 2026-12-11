import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

export function RouteNavigation() {
  const { key, pathname, search, hash } = useLocation()
  // Native fragment entries can share the router's default key across different URLs.
  const entryKey = JSON.stringify([key, pathname, search, hash])
  const navigationType = useNavigationType()
  const previousKey = useRef<string | null>(null)
  const positionKey = useRef(entryKey)
  const positions = useRef(new Map<string, { left: number; top: number }>())

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const remember = () => positions.current.set(positionKey.current, { left: window.scrollX, top: window.scrollY })
    window.addEventListener('scroll', remember, { passive: true })
    // Subscribe once, before the router: rapid history changes can precede a scroll event.
    window.addEventListener('popstate', remember, true)
    document.addEventListener('click', remember, true)
    return () => {
      window.history.scrollRestoration = previous
      window.removeEventListener('scroll', remember)
      window.removeEventListener('popstate', remember, true)
      document.removeEventListener('click', remember, true)
    }
  }, [])

  useLayoutEffect(() => {
    const changed = previousKey.current !== null && previousKey.current !== entryKey
    previousKey.current = entryKey
    positionKey.current = entryKey
    let id = hash.slice(1)
    try { id = decodeURIComponent(id) } catch { /* A malformed URL fragment is just an unmatched ID. */ }
    const target = id ? document.getElementById(id) : document.querySelector('main h1')

    if ((changed || hash) && target instanceof HTMLElement) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }

    const saved = positions.current.get(entryKey)
    if (navigationType === 'POP' && saved) {
      window.scrollTo({ ...saved, behavior: 'instant' })
    } else if (hash && target) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
    } else if (changed) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }

    positions.current.set(entryKey, { left: window.scrollX, top: window.scrollY })
  }, [entryKey, hash, navigationType])

  return null
}
