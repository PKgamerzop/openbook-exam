import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { mathParts, MathText } from './MathText'

describe('question math', () => {
  it('preserves ordinary text and supports inline and display equations', () => {
    expect(mathParts('A $5 item and a $10 item')).toEqual([{ text: 'A $5 item and a $10 item' }])
    expect(mathParts('Find \\(x^2\\).\\[\\frac{a}{b}\\]')).toEqual([
      { text: 'Find ' }, { text: 'x^2', display: false }, { text: '.' }, { text: '\\frac{a}{b}', display: true },
    ])
    const result = renderToStaticMarkup(<MathText value="Find \(x^2\)" />)
    expect(result).toContain('katex-mathml')
    expect(result).toContain('<math')
  })

  it('renders invalid equations as readable text and avoids trusted HTML', () => {
    const malformed = renderToStaticMarkup(<MathText value={'\\(\\frac{\\)'} />)
    expect(malformed).toContain('invalid equation')
    const untrusted = renderToStaticMarkup(<MathText value={'\\(\\href{javascript:alert(1)}{click}\\)'} />)
    expect(untrusted).not.toContain('href="javascript:')
    expect(renderToStaticMarkup(<MathText value="<img src=x onerror=alert(1)>" />)).not.toContain('<img')
  })
})
