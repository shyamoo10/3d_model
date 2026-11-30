import { randomUUID } from 'node:crypto'
import { AppError } from '../lib/errors.js'
import type { ImagePayload } from './types.js'

/**
 * Minimal client for public Gradio Spaces.
 *
 * A Gradio Space exposes four calls we need:
 *   POST /upload                     -> [local file path]
 *   POST /queue/join                 -> { event_id }
 *   GET  /queue/data?session_hash=.. -> server-sent events until process_completed
 *   GET  /file=<path>                -> the produced file
 *
 * The events stream interleaves heartbeat arrays with objects carrying `msg`,
 * so every payload is shape-checked before it is used.
 */

export interface GradioFile {
  path: string
  meta: { _type: 'gradio.FileData' }
}

export interface GradioOutputFile {
  path?: string
  url?: string
  name?: string
}

export interface GradioSession {
  upload(image: ImagePayload, filename: string): Promise<GradioFile>
  run(fnIndex: number, data: unknown[]): Promise<GradioOutputFile[]>
  download(file: GradioOutputFile): Promise<ImagePayload>
}

export interface GradioSessionOptions {
  baseUrl: string
  label: string
  signal: AbortSignal
}

const EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const failure = (label: string, message: string, detail?: string): AppError =>
  detail
    ? new AppError('PROVIDER_ERROR', `${label} ${message}`, detail)
    : new AppError('PROVIDER_ERROR', `${label} ${message}`)

export function createGradioSession(options: GradioSessionOptions): GradioSession {
  const base = options.baseUrl.replace(/\/+$/, '')
  const { label, signal } = options

  return {
    async upload(image, filename) {
      const form = new FormData()
      const bytes = Buffer.from(image.base64, 'base64')
      const name = `${filename}.${EXTENSION[image.mimeType] ?? 'jpg'}`
      form.append('files', new Blob([bytes], { type: image.mimeType }), name)

      const response = await fetch(`${base}/upload`, { method: 'POST', body: form, signal })
      if (!response.ok) {
        throw failure(label, `could not accept the photos (${response.status}).`)
      }
      const paths: unknown = await response.json().catch(() => null)
      const first = Array.isArray(paths) ? paths[0] : null
      if (typeof first !== 'string') {
        throw failure(label, 'rejected the photos.')
      }
      return { path: first, meta: { _type: 'gradio.FileData' } }
    },

    async run(fnIndex, data) {
      const sessionHash = randomUUID().replace(/-/g, '').slice(0, 12)
      const join = await fetch(`${base}/queue/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data,
          fn_index: fnIndex,
          session_hash: sessionHash,
          event_data: null,
          trigger_id: null,
        }),
        signal,
      })
      if (!join.ok) {
        throw failure(label, `is not accepting requests right now (${join.status}).`)
      }

      const stream = await fetch(`${base}/queue/data?session_hash=${sessionHash}`, {
        headers: { Accept: 'text/event-stream' },
        signal,
      })
      if (!stream.ok || !stream.body) {
        throw failure(label, `is not streaming results right now (${stream.status}).`)
      }

      const reader = stream.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let received = false

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        let boundary = buffer.indexOf('\n\n')
        while (boundary !== -1) {
          const block = buffer.slice(0, boundary)
          buffer = buffer.slice(boundary + 2)
          boundary = buffer.indexOf('\n\n')

          for (const line of block.split('\n')) {
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()
            if (!payload || payload === 'null') continue

            let event: unknown
            try {
              event = JSON.parse(payload)
            } catch {
              continue
            }
            if (typeof event !== 'object' || event === null || Array.isArray(event)) continue

            const record = event as {
              msg?: string
              success?: boolean
              output?: { data?: unknown[] }
              rank?: number
            }

            if (record.msg === 'process_completed') {
              if (!record.success) {
                throw failure(
                  label,
                  'could not render this combination. Try a clearer, full-body photo.',
                  JSON.stringify(record.output ?? {}).slice(0, 600),
                )
              }
              received = true
              const files = record.output?.data ?? []
              return files.map((item) =>
                typeof item === 'object' && item !== null ? (item as GradioOutputFile) : {},
              )
            }

            if (record.msg === 'unexpected_error') {
              throw failure(label, 'failed while rendering.', JSON.stringify(record).slice(0, 600))
            }

            if (record.msg === 'queue_full') {
              throw new AppError(
                'PROVIDER_ERROR',
                `${label} is busy with other people's requests. Try again in a minute.`,
              )
            }
          }
        }
      }

      if (!received) {
        throw failure(label, 'closed the connection before returning an image.')
      }
      throw failure(label, 'returned no image.')
    },

    async download(file) {
      const url = file.url ?? (file.path ? `${base}/file=${file.path}` : null)
      if (!url) throw failure(label, 'returned an unreadable result.')

      const response = await fetch(url, { signal })
      if (!response.ok) {
        throw failure(label, `result image could not be downloaded (${response.status}).`)
      }
      const mimeType = response.headers.get('content-type')?.split(';')[0] ?? 'image/jpeg'
      const bytes = Buffer.from(await response.arrayBuffer())
      if (bytes.byteLength === 0) {
        throw failure(label, 'returned an empty image.')
      }
      return { base64: bytes.toString('base64'), mimeType }
    },
  }
}
