import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './PlannerPreview.css'

export interface PlannerShot {
  src: string
  alt: string
}

const FOCUSABLE =
  'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

function focusable(dialog: HTMLElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
}

function IconChevron({ direction }: { direction: 'left' | 'right' }) {
  const d = direction === 'left' ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5'
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function PlannerPreview({ shots }: { shots: PlannerShot[] }) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const openerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const titleId = useId()
  const shot = shots[index] ?? shots[0]

  const close = useCallback(() => setOpen(false), [])

  const showPrev = useCallback(() => {
    setIndex((current) => (current <= 0 ? current : current - 1))
  }, [])

  const showNext = useCallback(() => {
    setIndex((current) => (current >= shots.length - 1 ? current : current + 1))
  }, [shots.length])

  useLayoutEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const opener = openerRef.current
    if (!dialog) return

    dialog.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        showPrev()
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        showNext()
        return
      }
      if (event.key !== 'Tab') return

      const nodes = focusable(dialog)
      if (nodes.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || active === dialog)) {
        event.preventDefault()
        first.focus()
      }
    }

    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && dialog.contains(event.target)) return
      const nodes = focusable(dialog)
      ;(nodes[0] ?? dialog).focus()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)

    const scrollY = window.scrollY
    const { style } = document.body
    const previous = {
      position: style.position,
      top: style.top,
      left: style.left,
      right: style.right,
      width: style.width,
    }
    style.position = 'fixed'
    style.top = `-${scrollY}px`
    style.left = '0'
    style.right = '0'
    style.width = '100%'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      style.position = previous.position
      style.top = previous.top
      style.left = previous.left
      style.right = previous.right
      style.width = previous.width
      window.scrollTo(0, scrollY)
      opener?.focus()
    }
  }, [open, close, showNext, showPrev])

  useLayoutEffect(() => {
    if (!open) return
    const active = document.activeElement
    if (active instanceof HTMLButtonElement && active.disabled) {
      dialogRef.current?.focus()
    }
  }, [open, index])

  if (!shot) return null

  const atStart = index <= 0
  const atEnd = index >= shots.length - 1

  return (
    <>
      <div className="home-planner__actions">
        <button
          ref={openerRef}
          type="button"
          className="home-btn home-planner__open"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            setIndex(0)
            setOpen(true)
          }}
        >
          See previews
        </button>
      </div>
      {open &&
        createPortal(
          <div
            className="planner-preview"
            onClick={(event) => {
              if (event.target === event.currentTarget) close()
            }}
          >
            <div
              ref={dialogRef}
              className="planner-preview__dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              onClick={(event) => {
                if (event.target === event.currentTarget) close()
              }}
            >
              <div className="planner-preview__bar">
                <button type="button" className="planner-preview__back" onClick={close}>
                  <IconChevron direction="left" />
                  Back
                </button>
                <h2 id={titleId} className="planner-preview__title">
                  Planner preview
                </h2>
                <button type="button" className="planner-preview__close" aria-label="Close" onClick={close}>
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                    <path
                      d="M6 6l12 12M18 6 6 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
              <div
                className="planner-preview__stage"
                onClick={(event) => {
                  if (event.target === event.currentTarget) close()
                }}
                onTouchStart={(event) => {
                  const point = event.changedTouches[0]
                  if (!point) return
                  touchStart.current = { x: point.clientX, y: point.clientY }
                }}
                onTouchEnd={(event) => {
                  const start = touchStart.current
                  touchStart.current = null
                  const point = event.changedTouches[0]
                  if (!start || !point) return
                  const dx = point.clientX - start.x
                  const dy = point.clientY - start.y
                  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return
                  if (dx > 0) showPrev()
                  else showNext()
                }}
              >
                <button
                  type="button"
                  className="planner-preview__nav planner-preview__nav--prev"
                  aria-label="Previous preview"
                  disabled={atStart}
                  onClick={showPrev}
                >
                  <IconChevron direction="left" />
                </button>
                <img src={shot.src} alt={shot.alt} draggable={false} />
                <button
                  type="button"
                  className="planner-preview__nav planner-preview__nav--next"
                  aria-label="Next preview"
                  disabled={atEnd}
                  onClick={showNext}
                >
                  <IconChevron direction="right" />
                </button>
              </div>
              <p className="planner-preview__caption" aria-live="polite">
                {index + 1} of {shots.length}. {shot.alt}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
