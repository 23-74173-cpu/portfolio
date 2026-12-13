import { readNumberToken, readTimeToken } from './pixel-tokens'

type PixelBlock = {
  x: number
  y: number
  order: number
  state: 0 | 1 | 2
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function createBlocks(width: number, height: number, cell: number): PixelBlock[] {
  const columns = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const blocks: PixelBlock[] = []

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const horizontal = columns > 1 ? x / (columns - 1) : 0
      const vertical = rows > 1 ? y / (rows - 1) : 0
      blocks.push({ x: x * cell, y: y * cell, order: .04 + (horizontal * .62 + vertical * .38) * .84, state: 0 })
    }
  }

  return blocks
}

/** Runs one finite, ordered block veil. The caller owns navigation and cancellation. */
export function startPixelRouteVeil(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}

  const bounds = canvas.getBoundingClientRect()
  if (!bounds.width || !bounds.height || document.hidden) return () => {}

  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.max(1, Math.round(bounds.width * ratio))
  const height = Math.max(1, Math.round(bounds.height * ratio))
  canvas.width = width
  canvas.height = height
  context.imageSmoothingEnabled = false
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#20211e'

  const cellRatio = readNumberToken('--pixel-transition-cell-ratio', .019)
  const minCell = readNumberToken('--pixel-transition-cell-min', 13)
  const maxCell = readNumberToken('--pixel-transition-cell-max', 28)
  const cellCss = clamp(Math.round((bounds.width / ratio) * cellRatio), minCell, maxCell)
  const cell = Math.max(1, Math.round(cellCss * ratio))
  const blocks = createBlocks(width, height, cell)
  for (const block of blocks) context.fillRect(block.x, block.y, cell, cell)

  const duration = clamp(readTimeToken('--pixel-transition-duration', 300), 280, 320)
  const activeWindow = readTimeToken('--pixel-transition-cell-window', 30) / duration
  const driftRatio = readNumberToken('--pixel-transition-drift', .08)
  const startedAt = performance.now()
  let frame = 0
  let finished = false
  canvas.dataset.active = 'true'
  canvas.dataset.state = 'playing'

  const finish = (state: 'done' | 'cancelled') => {
    if (finished) return
    finished = true
    if (frame) cancelAnimationFrame(frame)
    context.clearRect(0, 0, width, height)
    canvas.dataset.active = 'false'
    canvas.dataset.state = state
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('resize', onResize)
  }

  const onVisibilityChange = () => { if (document.hidden) finish('cancelled') }
  const onPageHide = () => finish('cancelled')
  const onResize = () => finish('cancelled')
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('resize', onResize)

  const tick = (now: number) => {
    if (finished) return
    const progress = Math.min(1, (now - startedAt) / duration)

    for (const block of blocks) {
      if (progress <= block.order || block.state === 2) continue
      const local = (progress - block.order) / activeWindow
      const originX = block.x
      const originY = block.y

      if (local >= 1) {
        context.clearRect(originX, originY, cell, cell)
        block.state = 2
        continue
      }

      const eased = clamp((local - .18) / .82, 0, 1)
      const smooth = eased * eased * (3 - 2 * eased)
      const size = Math.max(1, Math.round(cell * (1 - smooth)))
      const drift = Math.min(smooth * cell * driftRatio, (cell - size) / 2)
      context.clearRect(originX, originY, cell, cell)
      context.fillRect(
        Math.round(originX + (cell - size) / 2 + drift),
        Math.round(originY + (cell - size) / 2 + drift),
        size,
        size,
      )
      block.state = 1
    }

    if (progress >= 1) finish('done')
    else frame = requestAnimationFrame(tick)
  }

  frame = requestAnimationFrame(tick)
  return () => finish('cancelled')
}
