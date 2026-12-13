import { useLayoutEffect, useRef } from 'react'

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

type Props = { cells?: number; rows?: number; className?: string }

/** A static ordered-dither field. Decorative only; rendered once and never animated. */
export function DitherField({ cells = 28, rows = 6, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const rect = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round((rect.width || 96) * ratio))
    canvas.height = Math.max(1, Math.round((rect.height || 24) * ratio))

    const style = getComputedStyle(canvas)
    const parsedDensity = Number.parseFloat(style.getPropertyValue('--pixel-dither-density'))
    const density = Number.isFinite(parsedDensity) ? Math.min(1, Math.max(0, parsedDensity)) : .5
    const cellWidth = canvas.width / cells
    const cellHeight = canvas.height / rows

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = style.color || 'currentColor'
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cells; x += 1) {
        const ramp = x / Math.max(1, cells - 1) * .78 + y / Math.max(1, rows - 1) * .22
        const level = Math.min(.94, Math.max(.04, ramp * (.72 + density * .56)))
        const threshold = ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + .5) / 16
        if (level > threshold) context.fillRect(Math.round(x * cellWidth), Math.round(y * cellHeight), Math.ceil(cellWidth), Math.ceil(cellHeight))
      }
    }
  }, [cells, rows])

  return <canvas ref={canvasRef} className={['pixel-dither', className].filter(Boolean).join(' ')} aria-hidden="true" />
}
