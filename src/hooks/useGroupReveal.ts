import { useLayoutEffect, type RefObject } from 'react'
import { readTimeToken } from '../lib/pixel-tokens'

/** Arms grouped content below the fold and reveals each group once. */
export function useGroupReveal(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || !('IntersectionObserver' in window)) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motionQuery.matches) return

    let cleanup = () => {}
    const revealArmedItems = () => {
      root.querySelectorAll<HTMLElement>('[data-reveal-state="armed"]').forEach((item) => {
        item.dataset.revealState = 'revealed'
      })
    }
    const onMotionChange = () => { if (motionQuery.matches) revealArmedItems() }
    motionQuery.addEventListener('change', onMotionChange)

    const start = () => {
      if (motionQuery.matches) return
      const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-item]'))
      if (!items.length) return
      const stagger = readTimeToken('--pixel-stagger', 24)
      const maxDelay = readTimeToken('--pixel-stagger-max', 72)
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const item = entry.target as HTMLElement
          item.dataset.revealState = 'revealed'
          observer.unobserve(item)
        }
      }, { threshold: .08, rootMargin: '0px 0px -6% 0px' })

      for (const item of items) {
        const siblings = item.parentElement
          ? Array.from(item.parentElement.children).filter((node) => node.hasAttribute('data-reveal-item'))
          : []
        const position = Math.max(0, siblings.indexOf(item))
        item.style.setProperty('--reveal-delay', `${Math.min(position * stagger, maxDelay)}ms`)
        if (item.getBoundingClientRect().top < window.innerHeight * .92) {
          item.dataset.revealState = 'revealed'
          continue
        }
        item.dataset.revealState = 'armed'
        observer.observe(item)
      }

      cleanup = () => observer.disconnect()
    }

    const veil = document.querySelector<HTMLCanvasElement>('.route-pixel-veil')
    if (veil?.dataset.active === 'true') {
      const mutation = new MutationObserver(() => {
        if (veil.dataset.active !== 'true') {
          mutation.disconnect()
          window.clearTimeout(fallback)
          start()
        }
      })
      mutation.observe(veil, { attributes: true, attributeFilter: ['data-active'] })
      const fallback = window.setTimeout(() => { mutation.disconnect(); start() }, 700)
      cleanup = () => { mutation.disconnect(); window.clearTimeout(fallback) }
    } else {
      start()
    }

    return () => {
      cleanup()
      motionQuery.removeEventListener('change', onMotionChange)
    }
  }, [rootRef])
}
