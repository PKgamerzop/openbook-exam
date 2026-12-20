export type ToolBounds = { x: number; y: number; width: number; height: number }
export type Viewport = { width: number; height: number }
export type ToolGesture = 'move' | 'resize'

const margin = 8
const minimumWidth = 240
const minimumHeight = 160

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

export function constrainToolBounds(bounds: ToolBounds, viewport: Viewport): ToolBounds {
  const availableWidth = Math.max(1, viewport.width - 2 * margin)
  const availableHeight = Math.max(1, viewport.height - 2 * margin)
  const width = clamp(bounds.width, Math.min(minimumWidth, availableWidth), availableWidth)
  const height = clamp(bounds.height, Math.min(minimumHeight, availableHeight), availableHeight)
  return {
    width,
    height,
    x: clamp(bounds.x, margin, Math.max(margin, viewport.width - width - margin)),
    y: clamp(bounds.y, margin, Math.max(margin, viewport.height - height - margin)),
  }
}

export function adjustToolBounds(bounds: ToolBounds, gesture: ToolGesture, dx: number, dy: number, viewport: Viewport): ToolBounds {
  if (gesture === 'move') {
    return constrainToolBounds({ ...bounds, x: bounds.x + dx, y: bounds.y + dy }, viewport)
  }
  // Keep the top-left edge anchored while the user resizes from the opposite corner.
  const maxWidth = Math.max(1, viewport.width - bounds.x - margin)
  const maxHeight = Math.max(1, viewport.height - bounds.y - margin)
  return constrainToolBounds({
    ...bounds,
    width: clamp(bounds.width + dx, Math.min(minimumWidth, maxWidth), maxWidth),
    height: clamp(bounds.height + dy, Math.min(minimumHeight, maxHeight), maxHeight),
  }, viewport)
}

export function parseToolBounds(value: string | null, fallback: ToolBounds): ToolBounds {
  try {
    const bounds = JSON.parse(value ?? 'null') as ToolBounds | null
    if (bounds && [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) && bounds.width > 0 && bounds.height > 0) {
      return bounds
    }
  } catch {
    // A malformed or obsolete preference should not prevent tools from opening.
  }
  return fallback
}
