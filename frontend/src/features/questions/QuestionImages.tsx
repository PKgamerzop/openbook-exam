import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../app/Icon'
import './question-content.css'

export type QuestionImage = { id: string; alt: string }

export function questionImageUrl(path: string, id: string) {
  return '/api' + path + '/question-images/' + id
}

function ImageCard({ image, path, index }: { image: QuestionImage; path: string; index: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const src = questionImageUrl(path, image.id) + (retry ? `?retry=${retry}` : '')
  const description = image.alt || `Question image ${index + 1}`
  return <figure className="question-image-card">
    {failed ? <div className="question-image-error" role="alert">
      <p>Could not load {description}.</p>
      <button type="button" className="button-secondary" onClick={() => { setFailed(false); setRetry((n) => n + 1) }}>Retry image</button>
    </div> : <button type="button" className="question-image-open" aria-label={`View image full screen: ${description}`}
      onClick={() => { setZoom(false); dialog.current?.showModal() }}>
      <img src={src} alt={description} loading="lazy" onError={() => setFailed(true)} />
      <span><Icon name="expand" /> View full screen</span>
    </button>}
    <figcaption>{description}</figcaption>
    {createPortal(<dialog className="question-image-dialog" ref={dialog} aria-label={description}>
      <header>
        <strong>{description}</strong>
        <div>
          <button type="button" className="button-secondary" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            <Icon name={zoom ? 'shrink' : 'expand'} />{zoom ? 'Fit to screen' : 'Actual size'}
          </button>
          <button type="button" onClick={() => dialog.current?.close()}><Icon name="close" /> Close</button>
        </div>
      </header>
      <div className="question-image-stage" data-zoom={zoom}>
        <img src={src} alt={description} loading="lazy" />
      </div>
    </dialog>, document.body)}
  </figure>
}

export function QuestionImages({ images, path }: { images?: QuestionImage[]; path: string }) {
  if (!images?.length) return null
  return <div className="question-images">
    {images.map((image, index) => <ImageCard key={image.id} image={image} path={path} index={index} />)}
  </div>
}
