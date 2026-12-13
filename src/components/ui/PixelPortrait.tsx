import { useEffect, useRef, type RefObject } from 'react'
import { readNumberToken, readTimeToken } from '../../lib/pixel-tokens'

const SESSION_KEY = 'jedv:pixel-portrait-revealed'
const SKIP_KEY = 'jedv:pixel-portrait-skipped'
const STAGE_COUNT = 6

function hasPlayedThisSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1' || sessionStorage.getItem(SKIP_KEY) === '1'
  } catch {
    return true
  }
}

function rememberReveal() {
  try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* keep the sharp fallback */ }
}

function rememberSlowSkip() {
  try { sessionStorage.setItem(SKIP_KEY, '1') } catch { /* keep the sharp fallback */ }
}

function motionIsReduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function revealStages(cell: number) {
  return [cell, Math.round(cell * 2 / 3), Math.round(cell * 5 / 12), Math.max(4, Math.round(cell / 4)), Math.max(2, Math.round(cell / 8)), 1]
}

type Props = { imageRef: RefObject<HTMLImageElement | null> }

/** Finite, decorative reveal. The sharp source remains visible underneath. */
export function PixelPortrait({ imageRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const image = imageRef.current
    if (!canvas || !image || hasPlayedThisSession() || motionIsReduced()) return

    const context = canvas.getContext('2d')
    if (!context) return

    let animation = 0
    let stopped = false
    let width = 0
    let height = 0
    let levels: HTMLCanvasElement[] = []
    let drawnLevel = -1
    let lastOpacity = -1
    let cancelTransitionWait = () => {}
    let observer: IntersectionObserver | undefined
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    const setOpacity = (value: number) => {
      if (lastOpacity === value) return
      lastOpacity = value
      canvas.style.opacity = String(value)
    }

    const stop = (completed: boolean, state = completed ? 'done' : 'cancelled') => {
      if (stopped) return
      stopped = true
      if (animation) cancelAnimationFrame(animation)
      animation = 0
      cancelTransitionWait()
      observer?.disconnect()
      motionQuery.removeEventListener('change', onMotionChange)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      context.clearRect(0, 0, width, height)
      setOpacity(0)
      canvas.dataset.pixelReveal = state
      if (completed) rememberReveal()
    }

    const onMotionChange = () => { if (motionQuery.matches) stop(false) }
    const onVisibility = () => { if (document.hidden) stop(false) }
    const onPageHide = () => stop(false)

    const draw = (progress: number) => {
      if (!levels.length) return
      const eased = progress * progress * (3 - 2 * progress)
      const levelIndex = Math.min(levels.length - 1, Math.floor(eased * STAGE_COUNT))
      if (levelIndex !== drawnLevel) {
        context.clearRect(0, 0, width, height)
        const level = levels[levelIndex]
        if (level) context.drawImage(level, 0, 0, width, height)
        drawnLevel = levelIndex
      }
      setOpacity(progress < .84 ? 1 : Math.max(0, 1 - (progress - .84) / .16))
    }

    const play = () => {
      if (stopped) return
      if (document.hidden) { stop(false); return }
      const duration = Math.min(560, Math.max(450, readTimeToken('--pixel-reveal-duration', 520)))
      const startedAt = performance.now()
      const maxFrameGap = readTimeToken('--pixel-reveal-max-frame-gap', 100)
      canvas.dataset.pixelReveal = 'playing'
      drawnLevel = -1
      draw(0)
      let lastFrameAt = startedAt
      const tick = (now: number) => {
        if (stopped) return
        const frameGap = now - lastFrameAt
        lastFrameAt = now
        if (frameGap > maxFrameGap) {
          rememberSlowSkip()
          stop(false, 'skipped')
          return
        }
        const progress = Math.min(1, (now - startedAt) / duration)
        draw(progress)
        if (progress < 1) animation = requestAnimationFrame(tick)
        else stop(true)
      }
      animation = requestAnimationFrame(tick)
    }

    const build = () => {
      if (stopped || !image.complete || !image.naturalWidth) return
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) { stop(false); return }
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.round(rect.width * ratio))
      height = Math.max(1, Math.round(rect.height * ratio))
      canvas.width = width
      canvas.height = height

      const imageWidth = image.naturalWidth
      const imageHeight = image.naturalHeight
      const scale = Math.max(width / imageWidth, height / imageHeight)
      const offsetX = (width - imageWidth * scale) / 2
      const offsetY = (height - imageHeight * scale) * .36
      const sourceX = Math.max(0, -offsetX / scale)
      const sourceY = Math.max(0, -offsetY / scale)
      const sourceWidth = Math.min(imageWidth - sourceX, width / scale)
      const sourceHeight = Math.min(imageHeight - sourceY, height / scale)
      const contrast = readNumberToken('--pixel-contrast', 1.08)
      const filter = `grayscale(1) contrast(${contrast})`
      const stages = revealStages(readNumberToken('--pixel-cell-size', 16) * ratio).slice(0, -1)
      let filterBaked = false

      levels = stages.map((cell) => {
        const layer = document.createElement('canvas')
        layer.width = Math.max(1, Math.ceil(width / cell))
        layer.height = Math.max(1, Math.ceil(height / cell))
        const layerContext = layer.getContext('2d')
        if (layerContext) {
          if ('filter' in layerContext) {
            layerContext.filter = filter
            filterBaked = true
          }
          layerContext.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, layer.width, layer.height)
        }
        return layer
      })

      if (filterBaked) canvas.dataset.canvasFilter = 'true'
      context.imageSmoothingEnabled = false
      play()
    }

    const afterRouteVeil = () => {
      const veil = document.querySelector<HTMLCanvasElement>('.route-pixel-veil')
      if (!veil || veil.dataset.active !== 'true') { build(); return }
      const mutation = new MutationObserver(() => {
        if (veil.dataset.active !== 'true') {
          mutation.disconnect()
          window.clearTimeout(fallback)
          build()
        }
      })
      mutation.observe(veil, { attributes: true, attributeFilter: ['data-active'] })
      const fallback = window.setTimeout(() => { mutation.disconnect(); build() }, 700)
      cancelTransitionWait = () => { mutation.disconnect(); window.clearTimeout(fallback) }
    }

    const ready = image.decode ? image.decode().catch(() => undefined) : Promise.resolve()
    void ready.then(() => { if (!stopped) afterRouteVeil() })

    observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) stop(false)
    }, { threshold: 0 })
    observer.observe(canvas)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    motionQuery.addEventListener('change', onMotionChange)

    return () => stop(false)
  }, [imageRef])

  return <canvas ref={canvasRef} className="pixel-portrait" aria-hidden="true" />
}
