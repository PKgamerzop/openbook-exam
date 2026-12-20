import { describe, expect, it } from 'vitest'
import { adjustToolBounds, constrainToolBounds, parseToolBounds } from './floatingLayout'

const bounds = { x: 60, y: 100, width: 320, height: 260 }
const desktop = { width: 1440, height: 900 }

describe('floating tool layout', () => {
  it('moves within the viewport without changing window size', () => {
    expect(adjustToolBounds(bounds, 'move', 200, 150, desktop)).toEqual({ ...bounds, x: 260, y: 250 })
    expect(adjustToolBounds(bounds, 'move', -500, 2000, desktop)).toEqual({ ...bounds, x: 8, y: 632 })
  })

  it('resizes from the bottom-right without moving the title bar', () => {
    expect(adjustToolBounds(bounds, 'resize', 120, 140, desktop)).toEqual({ ...bounds, width: 440, height: 400 })
    expect(adjustToolBounds(bounds, 'resize', -500, -500, desktop)).toEqual({ ...bounds, width: 240, height: 160 })
    expect(adjustToolBounds(bounds, 'resize', 2000, 2000, desktop)).toEqual({ ...bounds, width: 1372, height: 792 })
  })

  it('restores saved layout and keeps a window accessible on smaller screens', () => {
    const saved = { x: 700, y: 250, width: 600, height: 500 }
    expect(parseToolBounds(JSON.stringify(saved), bounds)).toEqual(saved)
    expect(constrainToolBounds(saved, { width: 390, height: 700 })).toEqual({ x: 8, y: 192, width: 374, height: 500 })
    expect(parseToolBounds('{', bounds)).toEqual(bounds)
    expect(parseToolBounds('{"x":"bad","y":0,"width":240,"height":200}', bounds)).toEqual(bounds)
  })
})
