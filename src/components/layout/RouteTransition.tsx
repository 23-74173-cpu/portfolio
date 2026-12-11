import { flushSync } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEventHandler, type ReactNode } from 'react'
import { Link, resolvePath, useLocation, useNavigate, type LinkProps, type NavigateOptions, type To } from 'react-router-dom'
import { Logo } from '../ui/Logo'

const panels = [1, 2, 3, 4, 5] as const
const TransitionContext = createContext<((to: To, options: NavigateOptions) => void) | null>(null)

function motionIsAllowed() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [active, setActive] = useState(false)
  const [mode, setMode] = useState<'native' | 'css'>('native')
  const generation = useRef(0)
  const resetTimer = useRef<number | undefined>(undefined)

  const finish = useCallback((current: number) => {
    if (current !== generation.current) return
    window.clearTimeout(resetTimer.current)
    setActive(false)
  }, [])

  const showFallback = useCallback(() => {
    if (!motionIsAllowed()) return
    const current = ++generation.current
    window.clearTimeout(resetTimer.current)
    setMode('css')
    setActive(true)
    resetTimer.current = window.setTimeout(() => finish(current), 540)
  }, [finish])

  const go = useCallback((to: To, options: NavigateOptions) => {
    const target = resolvePath(to, location.pathname)
    if (!motionIsAllowed() || target.pathname === location.pathname) {
      navigate(to, options)
      return
    }

    const current = ++generation.current
    window.clearTimeout(resetTimer.current)
    const update = (transitionMode: 'native' | 'css') => flushSync(() => {
      setMode(transitionMode)
      setActive(true)
      navigate(to, options)
    })

    if (typeof document.startViewTransition !== 'function') {
      update('css')
      resetTimer.current = window.setTimeout(() => finish(current), 540)
      return
    }

    try {
      const startedAt = performance.now()
      const transition = document.startViewTransition(() => update('native'))
      void transition.finished.then(
        () => {
          if (current !== generation.current) return
          // Some engines finish after one frame despite declaring snapshot animations.
          // Keep the existing CSS feedback; navigation itself has already committed.
          if (performance.now() - startedAt < 100 && motionIsAllowed()) showFallback()
          else finish(current)
        },
        (error: unknown) => {
          finish(current)
          const interrupted = error instanceof DOMException && error.name === 'AbortError'
            || typeof error === 'string' && error.includes('Transition was skipped.')
          if (!interrupted) console.error('Route view transition failed.', error)
        },
      )
    } catch (error) {
      update('css')
      resetTimer.current = window.setTimeout(() => finish(current), 540)
      console.error('Route view transition fell back to CSS.', error)
    }
  }, [finish, location.pathname, navigate, showFallback])

  useEffect(() => {
    const onPopState = () => showFallback()
    window.addEventListener('popstate', onPopState, true)
    return () => {
      window.removeEventListener('popstate', onPopState, true)
      window.clearTimeout(resetTimer.current)
    }
  }, [showFallback])

  return (
    <TransitionContext.Provider value={go}>
      {children}
      <div className="route-curtain" data-active={active} data-mode={mode} aria-hidden="true">
        {panels.map((panel) => <span className="route-curtain__panel" data-panel={panel} key={panel} />)}
        <span className="route-curtain__label">
          <Logo tone="white" className="route-curtain__logo" />
          <span>John Eduard De Villa · changing page</span>
        </span>
      </div>
    </TransitionContext.Provider>
  )
}

type TransitionLinkProps = Omit<LinkProps, 'viewTransition' | 'onClick'> & {
  onClick?: MouseEventHandler<HTMLAnchorElement>
}

export function TransitionLink({ to, onClick, target, replace, state, relative, preventScrollReset, reloadDocument, ...rest }: TransitionLinkProps) {
  const go = useContext(TransitionContext)
  if (!go) throw new Error('TransitionLink must be inside RouteTransitionProvider.')
  const options: NavigateOptions = {
    ...(replace !== undefined && { replace }),
    ...(state !== undefined && { state }),
    ...(relative !== undefined && { relative }),
    ...(preventScrollReset !== undefined && { preventScrollReset }),
  }
  const linkOptions = {
    ...(target !== undefined && { target }),
    ...(replace !== undefined && { replace }),
    ...(state !== undefined && { state }),
    ...(relative !== undefined && { relative }),
    ...(preventScrollReset !== undefined && { preventScrollReset }),
    ...(reloadDocument !== undefined && { reloadDocument }),
  }

  return <Link to={to} {...linkOptions} {...rest} onClick={(event) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (target && target !== '_self') || reloadDocument) return
    event.preventDefault()
    go(to, options)
  }} />
}
