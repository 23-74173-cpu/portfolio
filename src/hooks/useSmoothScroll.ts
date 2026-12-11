import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, setLenis } from '../lib/gsap'
import { useReducedMotion } from './useMedia'

interface LenisLike {
  raf: (time: number) => void
  destroy: () => void
  on: (event: string, cb: () => void) => void
  scrollTo: (target: number | string | HTMLElement, opts?: Record<string, unknown>) => void
  stop: () => void
  start: () => void
}

export function useSmoothScroll() {
  const reduced = useReducedMotion()
  const lenisRef = useRef<LenisLike | null>(null)

  useEffect(() => {
    if (reduced) return
    let cancelled = false

    const start = async () => {
      const mod = await import('lenis')
      if (cancelled) return
      const Lenis = mod.default
      const lenis = new Lenis({
        duration: 1.1,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.6,
        infinite: false,
      }) as unknown as LenisLike
      lenisRef.current = lenis
      setLenis(lenis)

      lenis.on('scroll', ScrollTrigger.update)
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)

      const onAnchorClick = (event: MouseEvent) => {
        const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
        if (!anchor) return
        const hash = anchor.getAttribute('href')
        if (!hash || hash === '#') return
        const target = document.querySelector(hash)
        if (!target) return
        event.preventDefault()
        lenis.scrollTo(target as HTMLElement, { offset: -88, duration: 1.2 })
      }

      // store for cleanup
      ;(lenis as unknown as { __tick: (t: number) => void; __anchor: (e: MouseEvent) => void }).__tick = tick
      ;(lenis as unknown as { __anchor: (e: MouseEvent) => void }).__anchor = onAnchorClick
      document.addEventListener('click', onAnchorClick)
    }

    void start()

    return () => {
      cancelled = true
      const lenis = lenisRef.current as unknown as {
        __tick?: (t: number) => void
        __anchor?: (e: MouseEvent) => void
        destroy: () => void
      } | null
      if (lenis) {
        if (lenis.__tick) gsap.ticker.remove(lenis.__tick)
        if (lenis.__anchor) document.removeEventListener('click', lenis.__anchor)
        lenis.destroy()
      }
      setLenis(null)
      lenisRef.current = null
    }
  }, [reduced])

  // Keep triggers honest after fonts and images settle.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    if (document.fonts) {
      void document.fonts.ready.then(refresh)
    }
    const t = window.setTimeout(refresh, 1200)
    return () => window.clearTimeout(t)
  }, [])
}
