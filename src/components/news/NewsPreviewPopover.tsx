import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import NewsPreviewContent from '@/components/news/NewsPreviewContent'
import type { NewsItem } from '@/lib/market'
import { toPreviewArticle, type NewsArticle } from '@/lib/news'

let activePreviewId: string | null = null
const listeners = new Set<(id: string | null) => void>()

function setGlobalActivePreview(id: string | null) {
  activePreviewId = id
  for (const fn of listeners) fn(id)
}

function isTouchPrimary(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export default function NewsPreviewPopover({
  article,
  children,
  className,
}: {
  article: NewsItem | NewsArticle
  children: ReactNode
  className?: string
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({ top: 16, left: 16, width: 380 })
  const triggerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const openTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)
  const mounted = useRef(true)

  const clearTimers = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])

  const openNow = useCallback(() => {
    clearTimers()
    setGlobalActivePreview(id)
    setOpen(true)
  }, [clearTimers, id])

  const closeNow = useCallback(() => {
    clearTimers()
    setOpen(false)
    if (activePreviewId === id) setGlobalActivePreview(null)
  }, [clearTimers, id])

  const scheduleOpen = useCallback(() => {
    if (isTouchPrimary()) return
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    if (open) return
    const delay = activePreviewId !== null && activePreviewId !== id ? 50 : 200
    openTimer.current = window.setTimeout(() => {
      if (mounted.current) openNow()
    }, delay)
  }, [id, open, openNow])

  const scheduleClose = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
    closeTimer.current = window.setTimeout(() => {
      if (mounted.current) closeNow()
    }, 180)
  }, [closeNow])

  useEffect(() => {
    mounted.current = true
    const onGlobal = (nextId: string | null) => {
      if (nextId !== null && nextId !== id) {
        clearTimers()
        setOpen(false)
      }
    }
    listeners.add(onGlobal)
    return () => {
      mounted.current = false
      listeners.delete(onGlobal)
      clearTimers()
      if (activePreviewId === id) setGlobalActivePreview(null)
    }
  }, [clearTimers, id])

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const vw = window.innerWidth
    const vh = window.innerHeight
    const width = Math.min(380, vw - 24)
    const panelH = panelRef.current?.offsetHeight || 340

    if (vw < 640) {
      setCoords({
        width,
        left: Math.max(12, Math.round((vw - width) / 2)),
        top: Math.max(12, Math.round((vh - Math.min(panelH, vh - 24)) / 2)),
      })
      return
    }

    const r = el.getBoundingClientRect()
    const gap = 10
    let left: number
    if (r.right + gap + width <= vw - 12) {
      left = r.right + gap
    } else if (r.left - gap - width >= 12) {
      left = r.left - gap - width
    } else {
      left = Math.max(12, Math.min(vw - width - 12, r.left))
    }

    let top = r.top
    if (r.right + gap + width > vw - 12 && r.left - gap - width < 12) {
      top = r.bottom + 8 + panelH <= vh - 12 ? r.bottom + 8 : Math.max(12, r.top - panelH - 8)
    }
    top = Math.max(12, Math.min(vh - panelH - 12, top))
    setCoords({ top: Math.round(top), left: Math.round(left), width })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const raf = window.requestAnimationFrame(updatePosition)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNow()
    }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      closeNow()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [open, closeNow])

  const normalized = toPreviewArticle(article)
  const reducedMotion = prefersReducedMotion()

  return (
    <>
      <div
        ref={triggerRef}
        className={className}
        onMouseEnter={scheduleOpen}
        onMouseLeave={scheduleClose}
        onClick={(e) => {
          if (!isTouchPrimary()) return
          const target = e.target as HTMLElement
          if (target.closest('a,button')) return
          if (open) closeNow()
          else openNow()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.altKey) {
            e.preventDefault()
            if (open) closeNow()
            else openNow()
          }
        }}
      >
        {children}
      </div>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            {isTouchPrimary() && (
              <div
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
                onClick={closeNow}
                aria-hidden="true"
              />
            )}
            <div
              ref={panelRef}
              role="dialog"
              aria-label={`News preview: ${normalized.headline}`}
              onMouseEnter={() => {
                if (closeTimer.current !== null) {
                  window.clearTimeout(closeTimer.current)
                  closeTimer.current = null
                }
              }}
              onMouseLeave={scheduleClose}
              style={{ top: coords.top, left: coords.left, width: coords.width }}
              className={`fixed z-50 max-h-[calc(100vh-24px)] overflow-y-auto rounded-lg border border-line bg-card shadow-2xl ${
                reducedMotion ? '' : 'transition-opacity duration-150'
              }`}
            >
              <NewsPreviewContent article={normalized} onClose={closeNow} />
            </div>
          </>,
          document.body,
        )}
    </>
  )
}
