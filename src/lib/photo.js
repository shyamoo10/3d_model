/**
 * Local-only photo pipeline.
 *
 * Everything here runs in the browser on a canvas: nothing is fetched, posted
 * or stored. We estimate a silhouette, a skin tone, a hair colour and a face
 * crop, then project that crop onto the avatar's face cap.
 */

const ANALYSIS_MAX = 420
const DEFAULT_SKIN = '#d5a184'
const FACE_W = 512
const FACE_H = 576

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const SAMPLE_PHOTOS = {
  full: 'samples/demo-fullbody.jpg',
  selfie: 'samples/demo-selfie.jpg',
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return canvas
}

function context2d(canvas) {
  return canvas.getContext('2d', { willReadFrequently: true })
}

export function toHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

export async function decodeFile(file) {
  if (!file) throw new Error('No photo selected.')
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('That file is not an image. Use a JPG, PNG or WebP photo.')
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('That photo is over 25 MB. Please choose a smaller image.')
  }
  try {
    return await createImageBitmap(file)
  } catch {
    return await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve(img)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('That image could not be decoded. Try another photo.'))
      }
      img.src = url
    })
  }
}

export async function loadDemoPhoto(kind = 'full') {
  const base = import.meta.env.BASE_URL || '/'
  const url = `${base}${SAMPLE_PHOTOS[kind] || SAMPLE_PHOTOS.full}`
  const response = await fetch(url)
  if (!response.ok) throw new Error('The bundled demo photo could not be loaded.')
  const blob = await response.blob()
  return createImageBitmap(blob)
}

/* ------------------------------------------------------------------ */
/* Silhouette analysis                                                 */
/* ------------------------------------------------------------------ */

function median(values) {
  if (!values.length) return 0
  values.sort((a, b) => a - b)
  return values[Math.floor(values.length / 2)]
}

/**
 * Plain-background silhouette pass.
 *
 * The background is modelled per row from the left/right margin strips, which
 * copes with studio gradients and vignettes. Only the widest contiguous run in
 * each row counts, so stray specks and corner shadows cannot move the bbox.
 */
export function analyseSilhouette(bitmap) {
  const scale = Math.min(1, ANALYSIS_MAX / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  ctx.drawImage(bitmap, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)

  const edge = Math.max(2, Math.round(w * 0.035))
  const mask = new Uint8Array(w * h)

  for (let y = 0; y < h; y++) {
    const rsL = []
    const gsL = []
    const bsL = []
    const rsR = []
    const gsR = []
    const bsR = []
    for (let k = 0; k < edge; k++) {
      const left = (y * w + k) * 4
      const right = (y * w + (w - 1 - k)) * 4
      rsL.push(data[left])
      gsL.push(data[left + 1])
      bsL.push(data[left + 2])
      rsR.push(data[right])
      gsR.push(data[right + 1])
      bsR.push(data[right + 2])
    }
    // Studio backdrops are often graded left-to-right, so the background is
    // interpolated between the two margins instead of using one median.
    const lr = median(rsL)
    const lg = median(gsL)
    const lb = median(bsL)
    const rr = median(rsR)
    const rg = median(gsR)
    const rb = median(bsR)
    const span = Math.max(1, w - 1)

    for (let x = 0; x < w; x++) {
      const t = x / span
      const br = lr + (rr - lr) * t
      const bg = lg + (rg - lg) * t
      const bb = lb + (rb - lb) * t
      const i = (y * w + x) * 4
      const dr = data[i] - br
      const dg = data[i + 1] - bg
      const db = data[i + 2] - bb
      if (Math.sqrt(dr * dr + dg * dg + db * db) > 44) mask[y * w + x] = 1
    }
  }

  const runStart = new Int32Array(h).fill(-1)
  const runEnd = new Int32Array(h).fill(-1)
  for (let y = 0; y < h; y++) {
    let bestStart = -1
    let bestEnd = -1
    let current = -1
    for (let x = 0; x <= w; x++) {
      const on = x < w && mask[y * w + x] === 1
      if (on && current < 0) current = x
      if (!on && current >= 0) {
        if (x - current > bestEnd - bestStart) {
          bestStart = current
          bestEnd = x
        }
        current = -1
      }
    }
    if (bestStart >= 0) {
      runStart[y] = bestStart
      runEnd[y] = bestEnd
    }
  }

  let top = -1
  let bottom = -1
  let left = w
  let right = 0
  const minWidth = Math.max(3, Math.round(w * 0.01))
  for (let y = 0; y < h; y++) {
    if (runStart[y] < 0 || runEnd[y] - runStart[y] < minWidth) continue
    if (top < 0) top = y
    bottom = y
    left = Math.min(left, runStart[y])
    right = Math.max(right, runEnd[y])
  }

  if (top < 0 || bottom <= top) return { detected: false }

  const bboxW = right - left
  const bboxH = bottom - top
  if (bboxH < h * 0.35 || bboxW < w * 0.08) return { detected: false }

  const bandWidths = (from, to) => {
    const widths = []
    const y0 = Math.max(0, Math.round(top + bboxH * from))
    const y1 = Math.min(h - 1, Math.round(top + bboxH * to))
    for (let y = y0; y <= y1; y++) {
      if (runStart[y] >= 0) widths.push(runEnd[y] - runStart[y])
    }
    return widths
  }

  const percentile = (values, p) => {
    if (!values.length) return 0
    const sorted = [...values].sort((a, b) => a - b)
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))]
  }

  const shoulderPx = percentile(bandWidths(0.17, 0.26), 0.7)
  const hipPx = percentile(bandWidths(0.44, 0.56), 0.6)

  // The head is the only run in the first twelve percent of the subject.
  const centers = []
  const headWidths = []
  const headY0 = Math.round(top + bboxH * 0.02)
  const headY1 = Math.round(top + bboxH * 0.13)
  for (let y = headY0; y <= Math.min(h - 1, headY1); y++) {
    if (runStart[y] < 0) continue
    centers.push((runStart[y] + runEnd[y]) / 2)
    headWidths.push(runEnd[y] - runStart[y])
  }

  return {
    detected: true,
    bbox: {
      left: left / w,
      top: top / h,
      width: bboxW / w,
      height: bboxH / h,
    },
    subjectAspect: bboxH / Math.max(1, bboxW),
    shoulderRatio: shoulderPx / bboxH,
    hipRatio: hipPx / bboxH,
    head: centers.length
      ? { center: median(centers) / w, width: percentile(headWidths, 0.85) / w }
      : null,
  }
}

/* ------------------------------------------------------------------ */
/* Face crop                                                           */
/* ------------------------------------------------------------------ */

function clampRect(rect, W, H) {
  let side = Math.min(rect.side, Math.min(W, H))
  let x = rect.x
  let y = rect.y
  if (x < 0) x = 0
  if (y < 0) y = 0
  if (x + side > W) x = Math.max(0, W - side)
  if (y + side > H) y = Math.max(0, H - side)
  return { x, y, side }
}

export function computeFaceRect(bitmap, { photoType, bbox, headInfo, faceZoom = 1, faceOffset = 0 }) {
  const W = bitmap.width
  const H = bitmap.height
  const zoom = Math.min(1.8, Math.max(0.6, faceZoom))
  let side
  let x
  let y

  if (photoType === 'selfie') {
    side = (Math.min(W, H) * 0.66) / zoom
    x = W / 2 - side / 2
    y = H * 0.44 - side / 2 + faceOffset * side
  } else if (bbox) {
    const subjectH = bbox.height * H
    const head = headInfo && headInfo.width > 0 ? headInfo : null
    const headWidth = head ? head.width * W : subjectH * 0.145
    const headCenter = head ? head.center * W : (bbox.left + bbox.width / 2) * W
    side = Math.max(headWidth * 1.28, subjectH * 0.08) / zoom
    x = headCenter - side / 2
    y = bbox.top * H + subjectH * 0.004 + faceOffset * side
  } else {
    side = (H * 0.3) / zoom
    x = W / 2 - side / 2
    y = H * 0.06 + faceOffset * side
  }

  return clampRect({ x, y, side }, W, H)
}

/* ------------------------------------------------------------------ */
/* Colour + texture extraction                                         */
/* ------------------------------------------------------------------ */

function pickMedianPixel(pixels) {
  if (!pixels.length) return null
  pixels.sort((a, b) => a.lum - b.lum)
  return pixels[Math.floor(pixels.length / 2)]
}

function sampleSkin(bitmap, rect) {
  const size = 96
  const canvas = createCanvas(size, size)
  const ctx = context2d(canvas)
  ctx.drawImage(bitmap, rect.x, rect.y, rect.side, rect.side, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)
  const skin = []
  const all = []
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    if (data[i + 3] < 200) continue
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    all.push({ r, g, b, lum })
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    if (
      r > 48 &&
      g > 24 &&
      r > g &&
      g >= b * 0.82 &&
      r - b > 10 &&
      max - min > 10 &&
      max - min < 130 &&
      lum > 32 &&
      lum < 240
    ) {
      skin.push({ r, g, b, lum })
    }
  }
  const chosen = pickMedianPixel(skin.length > 60 ? skin : all)
  if (!chosen) return DEFAULT_SKIN
  // photos carry their own shadows; lift the estimate slightly toward the skin surface
  const lift = 1.06
  return toHex(
    Math.min(255, chosen.r * lift + 6),
    Math.min(255, chosen.g * lift + 4),
    Math.min(255, chosen.b * lift + 2),
  )
}

function sampleHair(bitmap, rect) {
  const size = 72
  const canvas = createCanvas(size, size)
  const ctx = context2d(canvas)
  // top band of the face crop usually contains hair on a portrait
  ctx.drawImage(
    bitmap,
    rect.x + rect.side * 0.08,
    rect.y,
    rect.side * 0.84,
    rect.side * 0.3,
    0,
    0,
    size,
    Math.round(size * 0.35),
  )
  const { data } = ctx.getImageData(0, 0, size, Math.round(size * 0.35))
  const dark = []
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (lum < 150) dark.push({ r, g, b, lum })
  }
  const chosen = pickMedianPixel(dark)
  if (!chosen || chosen.lum > 120) return { key: 'espresso', hex: '#3d271b' }
  return { key: null, hex: toHex(chosen.r, chosen.g, chosen.b), luminance: chosen.lum }
}

export function renderFaceTexture(bitmap, rect) {
  const canvas = createCanvas(FACE_W, FACE_H)
  const ctx = context2d(canvas)
  ctx.fillStyle = 'rgba(0,0,0,0)'
  ctx.fillRect(0, 0, FACE_W, FACE_H)

  const cover = Math.max(FACE_W / rect.side, FACE_H / rect.side)
  const dw = rect.side * cover
  const dh = rect.side * cover
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    bitmap,
    rect.x,
    rect.y,
    rect.side,
    rect.side,
    (FACE_W - dw) / 2,
    (FACE_H - dh) / 2,
    dw,
    dh,
  )

  // Feathered elliptical mask so the photo dissolves into the skin tone.
  ctx.globalCompositeOperation = 'destination-in'
  ctx.save()
  ctx.translate(FACE_W / 2, FACE_H / 2)
  ctx.scale(1, FACE_H / FACE_W)
  const gradient = ctx.createRadialGradient(0, 0, FACE_W * 0.2, 0, 0, FACE_W * 0.48)
  gradient.addColorStop(0, 'rgba(0,0,0,1)')
  gradient.addColorStop(0.58, 'rgba(0,0,0,1)')
  gradient.addColorStop(0.82, 'rgba(0,0,0,0.5)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(-FACE_W / 2, -FACE_W / 2, FACE_W, FACE_W)
  ctx.restore()

  return canvas
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                  */
/* ------------------------------------------------------------------ */

export function processPhoto(bitmap, { photoType = 'full', faceZoom = 1, faceOffset = 0 } = {}) {
  const silhouette = analyseSilhouette(bitmap)
  const bbox = silhouette.detected ? silhouette.bbox : null
  const headInfo = silhouette.detected ? silhouette.head : null
  const rect = computeFaceRect(bitmap, { photoType, bbox, headInfo, faceZoom, faceOffset })
  const skinColor = sampleSkin(bitmap, rect)
  const hair = sampleHair(bitmap, rect)
  const faceCanvas = renderFaceTexture(bitmap, rect)

  const warnings = []
  if (!silhouette.detected && photoType !== 'selfie') {
    warnings.push('Could not separate the subject from the background — using average proportions.')
  }
  if (rect.side < Math.min(bitmap.width, bitmap.height) * 0.12) {
    warnings.push('The face is small in this photo, so the projection will be soft.')
  }

  let measurements = null
  if (photoType === 'full' && silhouette.detected) {
    const bbox = silhouette.bbox
    // Head width is the most stable measurement in a portrait: dark hair
    // against a plain backdrop survives shadows and pale clothing.
    const headRatio = silhouette.head
      ? (silhouette.head.width * bitmap.width) / (bbox.height * bitmap.height)
      : 0
    const fromHead = headRatio * 2.55
    const fromSilhouette = silhouette.shoulderRatio
    const rawRatio = fromSilhouette >= 0.17 && fromSilhouette <= 0.31 ? fromSilhouette : fromHead
    const ratio = Math.min(0.31, Math.max(0.17, rawRatio || 0.24))
    measurements = {
      height: 1.72,
      build: Math.min(1.14, Math.max(0.87, 0.95 + (ratio - 0.22) * 1.9)),
      shoulderWidth: Math.min(0.52, Math.max(0.32, 1.72 * ratio)),
      hipWidth: Math.min(0.5, Math.max(0.3, 1.72 * ratio * 0.93)),
    }
  }

  return {
    faceCanvas,
    skinColor,
    hair,
    measurements,
    silhouette,
    faceRect: rect,
    warnings,
    suggestedType:
      silhouette.detected && silhouette.subjectAspect > 2.3
        ? 'full'
        : silhouette.detected && silhouette.subjectAspect < 1.7
          ? 'selfie'
          : null,
    stats: {
      detected: silhouette.detected,
      shoulderRatio: silhouette.shoulderRatio ?? null,
      faceSide: Math.round(rect.side),
      imageSize: `${bitmap.width} x ${bitmap.height}`,
    },
  }
}
