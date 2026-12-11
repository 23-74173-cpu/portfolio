import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type AnchorHTMLAttributes,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap, scrollToElement, scrollToTop } from '../../lib/gsap'
import { useReducedMotion } from '../../hooks/useMedia'
import { LogoMark } from './Logo'

interface TransitionCtx {
  go: (to: string) => void
}

const Ctx = createContext<TransitionCtx>({ go: () => undefined })

export function useTransition() {
  return useContext(Ctx)
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const reduced = useReducedMotion()
  const overlayRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const targetRef = useRef<string | null>(null)
  const navigatedRef = useRef<string | null>(null)
  const goRef = useRef<(to: string) => void>(() => undefined)
  const locationRef = useRef(location)
  useEffect(() => {
    locationRef.current = location
  }, [location])

  const go = useCallback(
    (to: string) => {
      const [path, hash] = to.split('#')
      const targetPath = path || locationRef.current.pathname

      if (targetPath === locationRef.current.pathname) {
        if (hash) {
          scrollToElement(`#${hash}`)
          if (window.location.hash !== `#${hash}`) {
            window.history.pushState(null, '', to)
          }
        } else scrollToTop(false)
        return
      }

      if (reduced || !overlayRef.current) {
        navigate(to)
        window.setTimeout(() => {
          if (hash) scrollToElement(`#${hash}`)
          else scrollToTop(true)
        }, 60)
        return
      }

      // Retarget an in-flight transition instead of dropping the click.
      targetRef.current = to
      if (busy.current) return
      busy.current = true
      navigatedRef.current = null

      const panels = overlayRef.current.querySelectorAll('.pt-panel')
      const overlay = overlayRef.current
      const tl = gsap.timeline({
        onComplete: () => {
          busy.current = false
          gsap.set(overlay, { autoAlpha: 0 })
          const pending = targetRef.current
          targetRef.current = null
          if (pending && pending !== navigatedRef.current) {
            window.setTimeout(() => goRef.current(pending), 0)
          }
        },
      })

      gsap.set(overlay, { autoAlpha: 1 })
      gsap.set(panels, { yPercent: 101 })
      gsap.set(labelRef.current, { opacity: 0 })

      tl.to(panels, {
        yPercent: 0,
        duration: 0.42,
        stagger: 0.032,
        ease: 'power4.inOut',
      })
        .to(labelRef.current, { opacity: 1, duration: 0.2 }, '-=0.15')
        .call(() => {
          const destination = targetRef.current ?? to
          navigatedRef.current = destination
          navigate(destination)
          scrollToTop(true)
        })
        .to(labelRef.current, { opacity: 0, duration: 0.15 }, '+=0.06')
        .to(
          panels,
          {
            yPercent: -101,
            duration: 0.55,
            stagger: 0.028,
            ease: 'power4.inOut',
          },
          '-=0.08',
        )
        .call(() => {
          const destination = navigatedRef.current
          const hashPart = destination?.split('#')[1]
          if (hashPart) scrollToElement(`#${hashPart}`)
        })
    },
    [navigate, reduced],
  )

  useEffect(() => {
    goRef.current = go
  }, [go])

  return (
    <Ctx.Provider value={{ go }}>
      {children}
      <div className="pt-overlay" ref={overlayRef} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="pt-panel" key={i} />
        ))}
        <div className="pt-label" ref={labelRef}>
          <LogoMark size={44} className="transition-logo" variant="inverse" />
          <span>JEDV / NEXT PAGE</span>
        </div>
      </div>
    </Ctx.Provider>
  )
}

type TransitionLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  to: string
  children: ReactNode
}

export function TransitionLink({ to, children, onClick, ...rest }: TransitionLinkProps) {
  const { go } = useTransition()

  return (
    <a
      href={to}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return
        }
        event.preventDefault()
        go(to)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
