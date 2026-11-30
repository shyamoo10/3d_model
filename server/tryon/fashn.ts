import { AppError } from '../lib/errors.js'
import { fetchImageAsPayload, requestJson } from '../lib/http.js'
import type { FashnMode } from '../config.js'
import type { TryOnInput, TryOnOutput, TryOnProvider } from './types.js'

/**
 * FASHN virtual try-on.
 *
 * Docs: https://docs.fashn.ai/api-reference/tryon-v1-6
 *   POST /v1/run                { model_name, inputs }  -> { id }
 *   GET  /v1/status/{id}                                 -> { status, output, error }
 *
 * `tryon-v1.6` is the stable, low-latency model. `tryon-max` is the higher
 * fidelity preview model and uses `product_image` instead of `garment_image`.
 */

const BASE_URL = 'https://api.fashn.ai/v1'

interface FashnRunResponse {
  id?: string
  error?: { name?: string; message?: string } | string | null
}

interface FashnStatusResponse {
  id: string
  status: 'starting' | 'in_queue' | 'processing' | 'completed' | 'failed'
  output?: string[] | null
  error?: { name?: string; message?: string } | string | null
}

interface FashnProviderOptions {
  apiKey?: string
  model: string
  mode: FashnMode
  timeoutMs: number
  pollIntervalMs?: number
}

const errorText = (error: FashnStatusResponse['error']): string => {
  if (!error) return 'unknown error'
  if (typeof error === 'string') return error
  return [error.name, error.message].filter(Boolean).join(': ') || 'unknown error'
}

const isDataUrl = (value: string): boolean => value.startsWith('data:')

const parseDataUrl = (value: string): { base64: string; mimeType: string } => {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(value)
  if (!match?.[1] || !match[2]) {
    throw new AppError('PROVIDER_ERROR', 'FASHN returned a malformed inline image.')
  }
  return { mimeType: match[1], base64: match[2] }
}

export function createFashnProvider(options: FashnProviderOptions): TryOnProvider {
  const pollInterval = options.pollIntervalMs ?? 1200
  const model = options.model
  const isMax = model === 'tryon-max'

  return {
    name: 'fashn',
    model,
    configured: Boolean(options.apiKey),
    async generate({ person, garment, category, signal }: TryOnInput): Promise<TryOnOutput> {
      if (!options.apiKey) {
        throw new AppError(
          'NOT_CONFIGURED',
          'No FASHN_API_KEY is configured on the server, so try-on is unavailable.',
        )
      }

      const inputs: Record<string, unknown> = isMax
        ? {
            model_image: person.base64,
            product_image: garment.base64,
            output_format: 'png',
            return_base64: true,
          }
        : {
            model_image: person.base64,
            garment_image: garment.base64,
            category,
            mode: options.mode,
            // The catalogue is photographed on a ghost mannequin.
            garment_photo_type: 'flat-lay',
            output_format: 'png',
            return_base64: true,
            moderation_level: 'conservative',
          }

      const queued = await requestJson<FashnRunResponse>(`${BASE_URL}/run`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${options.apiKey}` },
        body: { model_name: model, inputs },
        timeoutMs: 30_000,
        signal,
        provider: 'FASHN',
      })

      if (!queued.id) {
        throw new AppError('PROVIDER_ERROR', 'FASHN rejected the job.', errorText(queued.error))
      }

      const deadline = Date.now() + options.timeoutMs
      let attempt = 0
      while (Date.now() < deadline) {
        attempt += 1
        await new Promise((resolve) => setTimeout(resolve, attempt === 1 ? 600 : pollInterval))

        const status = await requestJson<FashnStatusResponse>(`${BASE_URL}/status/${queued.id}`, {
          headers: { Authorization: `Bearer ${options.apiKey}` },
          timeoutMs: 30_000,
          signal,
          provider: 'FASHN',
        })

        if (status.status === 'completed') {
          const output = status.output?.[0]
          if (!output) {
            throw new AppError('PROVIDER_ERROR', 'FASHN finished without returning an image.')
          }
          const image = isDataUrl(output)
            ? parseDataUrl(output)
            : await fetchImageAsPayload(output, 'FASHN', 30_000, signal)
          return { image, jobId: status.id }
        }

        if (status.status === 'failed') {
          throw new AppError('PROVIDER_ERROR', `FASHN could not render this try-on (${errorText(status.error)}).`)
        }
      }

      throw new AppError('TIMEOUT', 'FASHN is still rendering. Try again in a moment.')
    },
  }
}
