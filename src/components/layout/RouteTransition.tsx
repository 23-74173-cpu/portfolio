import { flushSync } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useRef, type MouseEventHandler, type ReactNode } from 'react'
import { Link, resolvePath, useLocation, useNavigate, type LinkProps, type NavigateOptions, type To } from 'react-router-dom'
import { startPixelRouteVeil } from '../../lib/pixel-route-veil'

const TransitionContext = createContext<((to: To, options: NavigateOptions) => void) | null>(null)

function motionIsAllowed() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && !window.matchMedia('(forced-colors: active)').matches
}

export function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const veilRef = useRef<HTMLCanvasElement>(null)
  const cancelVeilRef = useRef<() => void>(() => {})
  const pathnameRef = useRef(location.pathname)

  const startVeil = useCallback(() => {
    if (!motionIsAllowed()) return
    cancelVeilRef.current()
    const canvas = veilRef.current
    if (canvas) cancelVeilRef.current = startPixelRouteVeil(canvas)
  }, [])

  const cancelVeil = useCallback(() => {
    cancelVeilRef.current()
    cancelVeilRef.current = () => {}
  }, [])

  const go = useCallback((to: To, options: NavigateOptions) => {
    const target = resolvePath(to, location.pathname)
    if (!motionIsAllowed() || target.pathname === location.pathname) {
      pathnameRef.current = target.pathname
      navigate(to, options)
      return
    }

    startVeil()
    pathnameRef.current = target.pathname
    flushSync(() => navigate(to, options))
  }, [location.pathname, navigate, startVeil])

  useEffect(() => {
    pathnameRef.current = location.pathname
  }, [location.pathname])

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname
      if (nextPath === pathnameRef.current) return
      pathnameRef.current = nextPath
      startVeil()
    }
    const onPreferenceChange = () => {
      if (!motionIsAllowed()) cancelVeil()
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const forcedColors = window.matchMedia('(forced-colors: active)')
    window.addEventListener('popstate', onPopState, true)
    reducedMotion.addEventListener('change', onPreferenceChange)
    forcedColors.addEventListener('change', onPreferenceChange)
    return () => {
      window.removeEventListener('popstate', onPopState, true)
      reducedMotion.removeEventListener('change', onPreferenceChange)
      forcedColors.removeEventListener('change', onPreferenceChange)
      cancelVeil()
    }
  }, [cancelVeil, startVeil])

  return (
    <TransitionContext.Provider value={go}>
      {children}
      <canvas
        ref={veilRef}
        className="route-pixel-veil"
        aria-hidden="true"
        data-active="false"
        data-state="idle"
      />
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
