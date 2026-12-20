import katex from 'katex'
import { memo } from 'react'
import 'katex/dist/katex.min.css'
import './question-content.css'

// The explicit LaTeX delimiters leave ordinary text, currency and old questions intact.
export function mathParts(value: string) {
  const parts: { text: string; display?: boolean }[] = []
  const pattern = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g
  let end = 0
  for (const match of value.matchAll(pattern)) {
    if (match.index > end) parts.push({ text: value.slice(end, match.index) })
    parts.push({ text: match[1] ?? match[2], display: match[2] !== undefined })
    end = match.index + match[0].length
  }
  if (end < value.length) parts.push({ text: value.slice(end) })
  return parts
}

function Equation({ text, display }: { text: string; display: boolean }) {
  try {
    if (text.length > 8000) throw new Error('Equation is too long')
    const html = katex.renderToString(text, { displayMode: display, trust: false, throwOnError: true, maxExpand: 500, maxSize: 20 })
    return <span className={display ? 'equation-display' : 'equation-inline'} dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span className="equation-error" title="Invalid LaTeX equation">{text} (invalid equation)</span>
  }
}

export const MathText = memo(function MathText({ value, className = '' }: { value: string; className?: string }) {
  return <span className={`math-text ${className}`}>
    {mathParts(value).map((part, index) => part.display === undefined
      ? part.text
      : <Equation key={index} text={part.text} display={part.display} />)}
  </span>
})
