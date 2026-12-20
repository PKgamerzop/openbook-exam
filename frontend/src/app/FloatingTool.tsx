import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { adjustToolBounds, constrainToolBounds, parseToolBounds, type ToolBounds, type ToolGesture } from './floatingLayout'
import './floating-tool.css'

type Gesture = { pointer: number; kind: ToolGesture; x: number; y: number; start: ToolBounds; moved: boolean }

let frontLayer = 20

function viewportSize() {
  return { width: window.innerWidth, height: window.innerHeight }
}

export function FloatingTool({ title, layoutKey, initialBounds, open, onClose, children, portalTarget, bodyClassName = '' }: {
  title: string
  layoutKey: string
  initialBounds: ToolBounds
  open: boolean
  onClose: () => void
  children: ReactNode
  portalTarget?: HTMLElement | null
  bodyClassName?: string
}) {
  const storageKey = `openbook:tool-layout:v1:${layoutKey}`
  const [preferred, setPreferred] = useState(() => {
    try { return parseToolBounds(window.localStorage.getItem(storageKey), initialBounds) }
    catch { return initialBounds }
  })
  const [viewport, setViewport] = useState(viewportSize)
  const [layer, setLayer] = useState(frontLayer)
  const handle = useRef<HTMLButtonElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const latest = useRef(preferred)
  const bounds = constrainToolBounds(preferred, viewport)

  useEffect(() => {
    const resize = () => setViewport(viewportSize())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    handle.current?.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected && previous.getClientRects().length) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [open, portalTarget])

  function bringToFront() {
    setLayer(++frontLayer)
  }
  function remember(next: ToolBounds) {
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)) }
    catch { /* Layout remains in memory when browser storage is unavailable. */ }
  }
  function update(next: ToolBounds, persist = false) {
    latest.current = next
    setPreferred(next)
    if (persist) remember(next)
  }

  function start(event: PointerEvent<HTMLButtonElement>, kind: ToolGesture) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = { pointer: event.pointerId, kind, x: event.clientX, y: event.clientY, start: bounds, moved: false }
    latest.current = bounds
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current
    if (!active || active.pointer !== event.pointerId) return
    const dx = event.clientX - active.x
    const dy = event.clientY - active.y
    if (!dx && !dy && !active.moved) return
    active.moved = true
    update(adjustToolBounds(active.start, active.kind, dx, dy, viewport))
  }
  function finish(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current
    if (!active || active.pointer !== event.pointerId) return
    if (active.moved) remember(latest.current)
    gesture.current = null
  }
  function keyboard(event: KeyboardEvent<HTMLButtonElement>, kind: ToolGesture) {
    const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    const step = event.shiftKey ? 40 : 10
    update(adjustToolBounds(bounds, kind, direction[0] * step, direction[1] * step, viewport), true)
  }

  return createPortal(
    <div className="floating-tool" role="dialog" aria-label={title} hidden={!open}
      style={{ left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height, zIndex: layer }}
      onPointerDownCapture={bringToFront} onFocusCapture={bringToFront}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
      }}>
      <header className="floating-tool-header">
        <button ref={handle} type="button" className="floating-tool-drag" title="Drag to move, or use the arrow keys"
          aria-label={`Move ${title}`} onPointerDown={(event) => start(event, 'move')} onPointerMove={move}
          onPointerUp={finish} onLostPointerCapture={finish} onPointerCancel={finish} onKeyDown={(event) => keyboard(event, 'move')}>
          <Icon name="move" /><span>{title}</span>
        </button>
        <button type="button" className="button-quiet icon-button" title="Reset position and size" aria-label={`Reset ${title} position and size`}
          onClick={() => update(constrainToolBounds(initialBounds, viewport), true)}><Icon name="refresh" /></button>
        <button type="button" className="button-quiet icon-button" title="Close" aria-label={`Close ${title}`} onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <div className={`floating-tool-body ${bodyClassName}`}>{children}</div>
      <footer className="floating-tool-footer">
        <button type="button" className="floating-tool-resize" title="Drag to resize, or use the arrow keys" aria-label={`Resize ${title}`}
          onPointerDown={(event) => start(event, 'resize')} onPointerMove={move} onPointerUp={finish}
          onLostPointerCapture={finish} onPointerCancel={finish} onKeyDown={(event) => keyboard(event, 'resize')}>
          <Icon name="resize" />
        </button>
      </footer>
    </div>, portalTarget ?? document.body,
  )
}
