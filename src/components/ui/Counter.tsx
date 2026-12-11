import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useMedia'

interface CounterProps {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  duration?: number
  className?: string
}

export function Counter({ value, decimals = 0, suffix = '', prefix = '', duration = 1700, className }: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(reduced ? value : 0)
  const started = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduced) {
      setDisplay(value)
      return
    }

    let raf = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started.current) return
        started.current = true
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - t, 4)
          setDisplay(value * eased)
          if (t < 1) raf = requestAnimationFrame(tick)
          else setDisplay(value)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.3 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [value, duration, reduced])

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display)

  return (
    <span ref={ref} className={`tabular ${className ?? ''}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
