import { useId, useRef, useState } from 'react'
import { api } from '../../app/api'
import { Icon } from '../../app/Icon'
import { MathText } from '../questions/MathText'
import { QuestionImages, type QuestionImage } from '../questions/QuestionImages'

const templates = [
  { label: 'Inline equation', source: '\\(x^2\\)', selection: 'x^2', wrap: ['\\(', '\\)'] },
  { label: 'Display equation', source: '\\[x^2\\]', selection: 'x^2', wrap: ['\\[', '\\]'] },
  { label: 'Fraction', source: '\\(\\frac{a}{b}\\)', selection: 'a' },
  { label: 'Square root', source: '\\(\\sqrt{x}\\)', selection: 'x' },
  { label: 'Power / subscript', source: '\\(x^{2} + a_{1}\\)', selection: '2' },
  { label: 'Integral', source: '\\[\\int_{0}^{1} f(x)\\,dx\\]', selection: 'f(x)' },
  { label: 'Sum', source: '\\[\\sum_{i=1}^{n} x_i\\]', selection: 'x_i' },
  { label: 'Greek letters', source: '\\(\\alpha + \\beta = \\theta\\)', selection: '\\alpha' },
  { label: 'Matrix', source: '\\[\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\\]', selection: 'a & b' },
]

export function MathInput({ label, value, onChange, compact = false, maxLength }: {
  label: string; value: string; onChange: (value: string) => void; compact?: boolean; maxLength?: number
}) {
  const input = useRef<HTMLTextAreaElement>(null)
  const inputId = useId()
  function insert(index: number) {
    const textarea = input.current
    if (!textarea) return
    const template = templates[index]
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selection = value.slice(start, end)
    const source = selection && template.wrap ? template.wrap[0] + selection + template.wrap[1] : template.source
    const selectedText = selection && template.wrap ? selection : template.selection
    const next = value.slice(0, start) + source + value.slice(end)
    if (maxLength && next.length > maxLength) return
    onChange(next)
    requestAnimationFrame(() => {
      textarea.focus()
      const cursor = start + (source.includes(`{${selectedText}}`) ? source.indexOf(`{${selectedText}}`) + 1 : source.indexOf(selectedText))
      textarea.setSelectionRange(cursor, cursor + selectedText.length)
    })
  }
  return <div className={`math-input ${compact ? 'math-input-compact' : ''}`}>
    <div className="math-input-heading">
      <label htmlFor={inputId}>{label}</label>
      <select className="equation-insert" aria-label={`Insert equation in ${label}`} value="" onChange={(event) => insert(Number(event.target.value))}>
        <option value="" disabled>∑ Insert equation</option>
        {templates.map((template, index) => <option key={template.label} value={index}>{template.label}</option>)}
      </select>
    </div>
    <textarea ref={input} id={inputId} rows={compact ? 2 : 4} value={value} maxLength={maxLength}
      onChange={(event) => onChange(event.target.value)} />
    {(!compact || value.includes('\\(') || value.includes('\\[')) && <div className="math-input-preview">
      <span className="math-preview-label">Live preview</span>
      {value ? <MathText value={value} /> : <span className="muted">Enter question text or an equation.</span>}
    </div>}
  </div>
}

export function ImageEditor({ path, images, onChange, upload }: {
  path: string; images: QuestionImage[]; onChange: (images: QuestionImage[]) => void;
  upload: (action: () => Promise<void>) => Promise<void>
}) {
  const [notice, setNotice] = useState('')
  return <div className="question-image-editor">
    <h3>Question images</h3>
    <p className="muted">Attach diagrams or screenshots of the question. PNG, JPEG or WebP · up to 5 MB and 16 MP each · four per question.</p>
    {images.map((image, index) => <div className="question-image-edit-row" key={image.id}>
      <QuestionImages images={[image]} path={path} />
      <div>
        <label>Image {index + 1} description
          <input value={image.alt} maxLength={250} placeholder="Describe the diagram or question image" onChange={(event) => onChange(images.map((item, i) => i === index ? { ...item, alt: event.target.value } : item))} />
        </label>
        <button type="button" className="button-quiet" onClick={() => onChange(images.filter((_, i) => i !== index))}>Remove image</button>
      </div>
    </div>)}
    {images.length < 4 && <label className="question-image-picker">
      <span><Icon name="plus" /> Add image or diagram</span>
      <input type="file" aria-label="Add image or diagram" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        setNotice('')
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024) {
          setNotice('Choose a valid PNG, JPEG or WebP image up to 5 MB.')
          return
        }
        void upload(async () => {
          setNotice('Uploading image…')
          try {
            const { id } = await api<{ id: string }>(path + '/question-images', 'POST', file)
            if (images.some((image) => image.id === id)) { setNotice('This image is already attached.'); return }
            onChange([...images, { id, alt: `Question image ${images.length + 1}` }])
            setNotice('Image attached. Add a description and save the draft.')
          } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Image upload failed. Try again.')
          }
        })
      }} />
    </label>}
    {notice && <p role="status">{notice}</p>}
  </div>
}
