import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { loadConfig } from './config.js'
import { AppError, isAppError } from './lib/errors.js'
import { CATALOG, findGarment, readGarmentImage } from './tryon/catalog.js'
import { readResult, saveResult } from './tryon/results.js'
import { createProvider } from './tryon/index.js'

const config = loadConfig()
const provider = createProvider(config)
const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '30mb' }))

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/

interface ParsedImage {
  base64: string
  mimeType: string
}

function parsePersonPhoto(value: unknown): ParsedImage {
  if (typeof value !== 'string') {
    throw new AppError('BAD_REQUEST', 'Send the person photo as a base64 data URL.')
  }
  const match = DATA_URL.exec(value)
  if (!match?.[1] || !match[2]) {
    throw new AppError('INVALID_IMAGE', 'Only JPEG, PNG or WebP photos are supported.')
  }
  const base64 = match[2].replace(/\s+/g, '')
  const bytes = Math.floor((base64.length * 3) / 4)
  if (bytes > config.maxPersonBytes) {
    throw new AppError(
      'INVALID_IMAGE',
      `That photo is too large after processing (limit ${Math.round(config.maxPersonBytes / (1024 * 1024))} MB).`,
    )
  }
  return { base64, mimeType: match[1] }
}

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    provider: provider
      ? { name: provider.name, model: provider.model, configured: provider.configured }
      : { name: null, model: null, configured: false },
    maxPhotoMb: Math.round(config.maxPersonBytes / (1024 * 1024)),
  })
})

app.get('/api/catalog', (_request, response) => {
  response.json({ items: CATALOG.map(({ id, name, category }) => ({ id, name, category })) })
})

app.post('/api/tryon', async (request, response) => {
  const body = request.body as { person?: unknown; garmentId?: unknown } | undefined
  const startedAt = Date.now()

  try {
    if (!provider) {
      throw new AppError(
        'NOT_CONFIGURED',
        'Try-on is not configured on this server. Set TRYON_PROVIDER=kolors for the free engine, or add FASHN_API_KEY / GEMINI_API_KEY, then restart.',
      )
    }
    if (typeof body?.garmentId !== 'string') {
      throw new AppError('BAD_REQUEST', 'Choose a garment before requesting a try-on.')
    }

    const entry = findGarment(body.garmentId)
    if (!entry) {
      throw new AppError('BAD_REQUEST', `Unknown garment "${body.garmentId}".`)
    }

    const person = parsePersonPhoto(body.person)
    const garment = await readGarmentImage(entry)

    const output = await provider.generate({
      person,
      garment,
      category: entry.category,
    })

    const id = saveResult(output.image)
    response.json({
      resultUrl: `/api/results/${id}`,
      provider: provider.name,
      model: provider.model,
      garmentId: entry.id,
      durationMs: Date.now() - startedAt,
    })
  } catch (error) {
    const appError =
      isAppError(error) ? error : new AppError('PROVIDER_ERROR', 'The try-on request failed.')
    if (!isAppError(error)) {
      console.error('[tryon] unexpected failure', error)
    } else if (appError.detail) {
      console.error(`[tryon] ${appError.code}: ${appError.message} — ${appError.detail}`)
    }
    response.status(appError.status).json({
      error: { code: appError.code, message: appError.message },
    })
  }
})

app.get('/api/results/:id', (request, response) => {
  const entry = readResult(String(request.params.id ?? ''))
  if (!entry) {
    response.status(404).json({ error: { code: 'NOT_FOUND', message: 'That render has expired.' } })
    return
  }
  response
    .set('Content-Type', entry.mimeType)
    .set('Cache-Control', 'private, max-age=900')
    .send(Buffer.from(entry.base64, 'base64'))
})

app.use('/api', (_request, response) => {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Unknown API route.' } })
})

const distDir = path.resolve(process.cwd(), 'dist')
if (existsSync(distDir)) {
  app.use(express.static(distDir, { index: 'index.html' }))
  app.use((request, response, next) => {
    if (request.method !== 'GET' || request.path.startsWith('/api')) {
      next()
      return
    }
    response.sendFile(path.join(distDir, 'index.html'))
  })
}

app.listen(config.port, () => {
  const status = provider
    ? provider.configured
      ? `${provider.name} (${provider.model}) ready`
      : `${provider.name} selected but missing its API key`
    : 'no provider configured — try-on requests will explain how to set one up'
  console.log(`[mirra] API on http://localhost:${config.port} — ${status}`)
})
