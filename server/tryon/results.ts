import { randomUUID } from 'node:crypto'
import type { ImagePayload } from './types.js'

/**
 * Rendered images are held for a bounded time so the browser can fetch them by
 * URL (cheap to cache, easy to compare) without shipping megabytes of base64
 * back through JSON. Nothing is written to disk.
 */

const TTL_MS = 30 * 60 * 1000
const MAX_ENTRIES = 48

interface StoredImage extends ImagePayload {
  createdAt: number
}

const store = new Map<string, StoredImage>()

function prune(): void {
  const now = Date.now()
  for (const [id, entry] of store) {
    if (now - entry.createdAt > TTL_MS) store.delete(id)
  }
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value
    if (oldest === undefined) break
    store.delete(oldest)
  }
}

export function saveResult(image: ImagePayload): string {
  prune()
  const id = randomUUID()
  store.set(id, { ...image, createdAt: Date.now() })
  return id
}

export function readResult(id: string): StoredImage | undefined {
  const entry = store.get(id)
  if (!entry) return undefined
  if (Date.now() - entry.createdAt > TTL_MS) {
    store.delete(id)
    return undefined
  }
  return entry
}
