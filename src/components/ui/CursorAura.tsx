import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import { usePointerFine, useReducedMotion } from '../../hooks/useMedia'

export function CursorAura() {
  const ref = useRef<HTMLDivElement>(null)
  const fine = usePointerFine()
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!fine || reduced) return
    const el = ref.current
    if (!el) return

    const xTo = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3.out' })

    const onMove = (e: PointerEvent) => {
      el.classList.add('is-visible')
      xTo(e.clientX - 13)
      yTo(e.clientY - 13)
    }
    const onOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('a, button, input, textarea, select, [data-cursor]')) {
        el.classList.add('is-active')
      } else {
        el.classList.remove('is-active')
      }
    }
    const onLeave = () => el.classList.remove('is-visible')

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [fine, reduced])

  if (!fine || reduced) return null
  return <div className="cursor-aura" ref={ref} aria-hidden="true" />
}
