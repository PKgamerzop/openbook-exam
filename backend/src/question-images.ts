import { createHash } from 'node:crypto'
import sharp from 'sharp'

export const maxQuestionImageBytes = 5 * 1024 * 1024
export const maxQuestionImages = 4
export const imageIdPattern = /^[a-f0-9]{64}$/

export type QuestionImage = { id: string; alt: string }

export function questionImageSetupMessage(code: string): string | undefined {
  if (code === 'PGRST205' || code === '42P01' || code === '42501') {
    return 'Question image storage is not set up. An administrator must run supabase/migrations/202612200001_exam_question_images.sql in the configured Supabase SQL Editor, then retry the upload.'
  }
}

export function questionImageIds(questions: unknown[]): Set<string> | null {
  const ids = new Set<string>()
  for (const question of questions) {
    if (!question || typeof question !== 'object') return null
    const images = (question as { images?: unknown }).images
    if (images === undefined) continue
    if (!Array.isArray(images) || images.length > maxQuestionImages) return null
    const seen = new Set<string>()
    for (const image of images) {
      if (!image || typeof image.id !== 'string' || !imageIdPattern.test(image.id) ||
          typeof image.alt !== 'string' || !image.alt.trim() || image.alt.length > 250 || seen.has(image.id)) return null
      seen.add(image.id)
      ids.add(image.id)
    }
  }
  return ids
}

export function publishedQuestionImages(question: { images?: QuestionImage[] }): QuestionImage[] {
  return (question.images ?? []).map(({ id, alt }) => ({ id, alt }))
}

export async function normalizeQuestionImage(bytes: Buffer) {
  if (!bytes.length || bytes.length > maxQuestionImageBytes) throw new Error('Choose an image up to 5 MB.')
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const jpeg = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
  const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
  if (!png && !jpeg && !webp) throw new Error('Choose a PNG, JPEG or WebP image.')
  const image = sharp(bytes, { limitInputPixels: 16_000_000, failOn: 'warning' })
  const metadata = await image.metadata()
  if (!['png', 'jpeg', 'webp'].includes(metadata.format ?? '') || (metadata.pages ?? 1) !== 1) {
    throw new Error('Choose a still PNG, JPEG or WebP image.')
  }
  const content = await image.rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 95 }).timeout({ seconds: 5 }).toBuffer()
  if (content.length > maxQuestionImageBytes) throw new Error('Choose a smaller image.')
  return { id: createHash('sha256').update(content).digest('hex'), content }
}
