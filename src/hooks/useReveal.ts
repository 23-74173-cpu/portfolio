import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { useReducedMotion } from './useMedia'

/**
 * Pairs ScrollTrigger with the page content. Supports:
 * data-reveal="rise" | "clip" | "line" | "stagger" | "scale"
 * data-delay="0.1"
 */
export function useReveal(deps: unknown[] = []) {
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const items = gsap.utils.toArray<HTMLElement>('[data-reveal]')

    const ctx = gsap.context(() => {
      items.forEach((el) => {
        if (el.dataset.revealed === 'true') return
        const kind = el.dataset.reveal
        const delay = Number(el.dataset.delay ?? 0)
        const trigger = {
          trigger: el,
          start: 'top 88%',
          once: true,
        }

        if (kind === 'clip') {
          gsap.fromTo(
            el,
            { clipPath: 'inset(0 0 102% 0)', y: 20 },
            {
              clipPath: 'inset(0 0 0% 0)',
              y: 0,
              duration: 1.15,
              ease: 'expo.out',
              delay,
              scrollTrigger: trigger,
              onStart: () => {
                el.dataset.revealed = 'true'
              },
            },
          )
        } else if (kind === 'line') {
          gsap.fromTo(
            el,
            { scaleX: 0 },
            {
              scaleX: 1,
              transformOrigin: 'left center',
              duration: 1.2,
              ease: 'expo.out',
              delay,
              scrollTrigger: trigger,
            },
          )
        } else if (kind === 'scale') {
          gsap.fromTo(
            el,
            { scale: 0.94, autoAlpha: 0 },
            {
              scale: 1,
              autoAlpha: 1,
              duration: 1,
              ease: 'expo.out',
              delay,
              scrollTrigger: trigger,
            },
          )
        } else if (kind === 'stagger') {
          const kids = el.children
          if (!kids.length) return
          gsap.fromTo(
            kids,
            { y: 30, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.9,
              ease: 'expo.out',
              stagger: 0.07,
              delay,
              scrollTrigger: trigger,
            },
          )
        } else {
          gsap.fromTo(
            el,
            { y: 34, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.95,
              ease: 'expo.out',
              delay,
              scrollTrigger: trigger,
            },
          )
        }
      })
    })

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 120)

    return () => {
      window.clearTimeout(refresh)
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps])
}

/** Magnetic hover for small interactive elements. */
export function useMagnetic<T extends HTMLElement>(strength = 0.25) {
  const ref = useRef<T>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    const xTo = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3.out' })

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      xTo((e.clientX - (rect.left + rect.width / 2)) * strength)
      yTo((e.clientY - (rect.top + rect.height / 2)) * strength)
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [reduced, strength])

  return ref
}
