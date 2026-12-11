import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { X } from 'lucide-react'
import { Logo } from './Logo'

export type CertificatePreview = {
  title: string
  issuer: string
  image: string
  width: number
  height: number
}

type ScrollState = {
  htmlOverflow: string
  bodyOverflow: string
  bodyPaddingRight: string
}

export function CertificateModal({ certificate, onClose }: { certificate: CertificatePreview | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const scrollState = useRef<ScrollState | null>(null)
  const [lastCertificate, setLastCertificate] = useState<CertificatePreview | null>(certificate)
  if (certificate && certificate !== lastCertificate) setLastCertificate(certificate)

  // Keep the last preview mounted while the native dialog animates out.
  const content = certificate ?? lastCertificate

  function lockScroll() {
    if (scrollState.current) return
    const root = document.documentElement
    const body = document.body
    const scrollbar = window.innerWidth - root.clientWidth
    scrollState.current = {
      htmlOverflow: root.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPaddingRight: body.style.paddingRight,
    }
    root.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
  }

  function unlockScroll() {
    const state = scrollState.current
    if (!state) return
    document.documentElement.style.overflow = state.htmlOverflow
    document.body.style.overflow = state.bodyOverflow
    document.body.style.paddingRight = state.bodyPaddingRight
    scrollState.current = null
  }

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (certificate) {
      if (!node.open) {
        previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        node.showModal()
        lockScroll()
      }
      const frame = requestAnimationFrame(() => closeButton.current?.focus())
      return () => cancelAnimationFrame(frame)
    }

    if (node.open) {
      node.close()
      unlockScroll()
      const target = previousFocus.current
      if (target?.isConnected) {
        window.requestAnimationFrame(() => target.focus())
      }
    }
  }, [certificate])

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    const cancel = (event: Event) => {
      event.preventDefault()
      onClose()
    }
    node.addEventListener('cancel', cancel)
    return () => node.removeEventListener('cancel', cancel)
  }, [onClose])

  useEffect(() => () => {
    if (dialog.current?.open) dialog.current.close()
    unlockScroll()
  }, [])

  function closeFromBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose()
  }

  // Firefox can leave the native dialog when tabbing past its last control, so
  // cycle focus explicitly. Chromium already traps it; this keeps both aligned.
  function cycleFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')]
    if (focusable.length === 0) return
    const first = focusable[0]!
    const last = focusable[focusable.length - 1]!
    const active = document.activeElement
    if (!event.currentTarget.contains(active)) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
      return
    }
    if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      ref={dialog}
      className="certificate-modal"
      aria-labelledby="certificate-modal-title"
      aria-describedby="certificate-modal-issuer"
      onClick={closeFromBackdrop}
      onKeyDown={cycleFocus}
      data-certificate-modal
    >
      {content ? (
        <div className="certificate-modal__panel">
          <header className="certificate-modal__header">
            <Logo tone="white" className="certificate-modal__wordmark" />
            <svg className="certificate-modal__accent" viewBox="0 0 180 64" aria-hidden="true" focusable="false">
              <g fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M2 61 62 1M34 63 94 3M66 63 126 3" />
                <circle cx="146" cy="18" r="11" />
                <circle cx="146" cy="18" r="4" />
              </g>
            </svg>
            <button ref={closeButton} type="button" className="certificate-modal__close" onClick={onClose} aria-label="Close certificate preview">
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </header>
          <div className="certificate-modal__body">
            <div className="certificate-modal__heading">
              <h2 id="certificate-modal-title">{content.title}</h2>
              <p id="certificate-modal-issuer">{content.issuer}</p>
            </div>
            <figure className="certificate-modal__figure">
              <img
                src={content.image}
                width={content.width}
                height={content.height}
                alt={`${content.title} certificate issued by ${content.issuer}`}
                decoding="async"
              />
            </figure>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
