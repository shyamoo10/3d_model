import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { AppError } from '../lib/errors.js'
import type { GarmentCategory, ImagePayload } from './types.js'

export interface CatalogEntry {
  id: string
  name: string
  category: GarmentCategory
  file: string
}

/**
 * The catalogue lives on the server so a request can never point the try-on
 * model at an arbitrary file or remote URL.
 */
export const CATALOG: readonly CatalogEntry[] = [
  { id: 'silk-slip-dress', name: 'Silk Slip Dress', category: 'one-pieces', file: 'silk-slip-dress.jpg' },
  { id: 'wool-blazer', name: 'Tailored Wool Blazer', category: 'tops', file: 'wool-blazer.jpg' },
  { id: 'poplin-shirt', name: 'Cotton Poplin Shirt', category: 'tops', file: 'poplin-shirt.jpg' },
  { id: 'knit-sweater', name: 'Mohair Knit Sweater', category: 'tops', file: 'knit-sweater.jpg' },
  { id: 'wide-leg-trousers', name: 'Wide-Leg Trousers', category: 'bottoms', file: 'wide-leg-trousers.jpg' },
  { id: 'leather-jacket', name: 'Leather Biker Jacket', category: 'tops', file: 'leather-jacket.jpg' },
]

export function findGarment(id: string): CatalogEntry | undefined {
  return CATALOG.find((entry) => entry.id === id)
}

const GARMENT_DIR = path.resolve(process.cwd(), 'public', 'garments')

export async function readGarmentImage(entry: CatalogEntry): Promise<ImagePayload> {
  try {
    const bytes = await readFile(path.join(GARMENT_DIR, entry.file))
    return { base64: bytes.toString('base64'), mimeType: 'image/jpeg' }
  } catch (error) {
    throw new AppError(
      'PROVIDER_ERROR',
      `Garment image "${entry.file}" is missing from public/garments.`,
      error instanceof Error ? error.message : String(error),
    )
  }
}
