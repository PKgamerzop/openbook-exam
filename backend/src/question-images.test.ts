import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { maxQuestionImageBytes, normalizeQuestionImage, questionImageIds, publishedQuestionImages, questionImageSetupMessage } from './question-images.js'

test('normalizes a real diagram to immutable WebP bytes and rejects unsafe uploads', async () => {
  const source = await sharp({ create: { width: 40, height: 20, channels: 3, background: '#ffffff' } }).png().toBuffer()
  const first = await normalizeQuestionImage(source)
  const second = await normalizeQuestionImage(source)
  assert.equal(first.id, second.id)
  assert.equal((await sharp(first.content).metadata()).format, 'webp')
  await assert.rejects(normalizeQuestionImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')))
  await assert.rejects(normalizeQuestionImage(source.subarray(0, 10)))
  await assert.rejects(normalizeQuestionImage(Buffer.alloc(maxQuestionImageBytes + 1)))
})

test('validates attachment IDs, descriptions and per-question limits while accepting legacy questions', () => {
  const image = { id: 'a'.repeat(64), alt: 'Circuit diagram' }
  assert.deepEqual(questionImageIds([{ stem: 'Old question' }]), new Set())
  assert.deepEqual(questionImageIds([{ images: [image] }, { images: [image] }]), new Set([image.id]))
  assert.equal(questionImageIds([{ images: [image, image] }]), null)
  assert.equal(questionImageIds([{ images: [{ ...image, id: '../other-exam' }] }]), null)
  assert.equal(questionImageIds([{ images: [{ ...image, alt: '' }] }]), null)
  assert.equal(questionImageIds([{ images: Array.from({ length: 5 }, (_, i) => ({ ...image, id: String(i).repeat(64) })) }]), null)
  assert.deepEqual(publishedQuestionImages({ images: [image] }), [image])
})

test('identifies missing image storage and permission errors with migration instructions', () => {
  for (const code of ['PGRST205', '42P01', '42501']) {
    assert.match(questionImageSetupMessage(code) ?? '', /202612200001_exam_question_images\.sql/)
  }
  assert.equal(questionImageSetupMessage('23505'), undefined)
  assert.equal(questionImageSetupMessage('57014'), undefined)
})
