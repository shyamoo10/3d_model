import type { PersonPhoto } from '../features/tryon/types'

/** Longest edge sent to the try-on model. Bigger adds latency, not quality. */
const MAX_EDGE = 1400
const JPEG_QUALITY = 0.92
const MAX_BYTES = 20 * 1024 * 1024

/** Formats Chrome/Safari can decode in a canvas. Anything else is converted. */
const HEIC = /^image\/(heic|heif)$/i

export class PhotoError extends Error {}

/**
 * Only the size is checked up front. The format is judged by actually decoding
 * the file, so a browser that does support a format (Safari opens HEIC) is not
 * rejected for its MIME type alone.
 */
export function assertPhotoFile(file: File): void {
  if (file.size > MAX_BYTES) {
    throw new PhotoError('That file is larger than 20 MB. Please choose a smaller photo.')
  }
  if (HEIC.test(file.type)) {
    throw new PhotoError(
      'iPhone HEIC photos cannot be read here. Open the photo on your phone, share it as JPEG, or set Settings → Camera → Formats → Most Compatible.',
    )
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new PhotoError('That file is not an image. Choose a JPEG, PNG, WebP or HEIC photo.')
  }
}

async function decode(file: File | Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file)
    } catch {
      /* fall through to the <img> path */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () =>
        reject(
          new PhotoError(
            'That image could not be read. Use a JPEG, PNG or WebP photo — HEIC files from iPhones need converting first.',
          ),
        )
      image.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function sizeOf(source: ImageBitmap | HTMLImageElement): { width: number; height: number } {
  return source instanceof HTMLImageElement
    ? { width: source.naturalWidth, height: source.naturalHeight }
    : { width: source.width, height: source.height }
}

/**
 * Decode, cap the resolution and normalise to JPEG. The photo is processed in
 * the browser; only this prepared image is sent to the server for fitting.
 */
export async function preparePhoto(source: File | Blob, name: string): Promise<PersonPhoto> {
  if (source instanceof File) assertPhotoFile(source)

  const image = await decode(source)
  const original = sizeOf(image)
  if (!original.width || !original.height) {
    throw new PhotoError('That image has no readable pixels.')
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(original.width, original.height))
  const width = Math.max(1, Math.round(original.width * scale))
  const height = Math.max(1, Math.round(original.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new PhotoError('This browser cannot process images.')

  // JPEG has no alpha channel, so flatten transparency onto white first.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, width, height)

  if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()

  return {
    dataUrl: canvas.toDataURL('image/jpeg', JPEG_QUALITY),
    name,
    width,
    height,
  }
}

export async function loadSamplePhoto(url: string, name: string): Promise<PersonPhoto> {
  const response = await fetch(url)
  if (!response.ok) throw new PhotoError('That sample photo is not available.')
  return preparePhoto(await response.blob(), name)
}

export function downloadImage(url: string, filename: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}
