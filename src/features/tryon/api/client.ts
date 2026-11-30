import type { ProviderStatus } from '../types'

export class ApiError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

interface HealthResponse {
  ok: boolean
  provider: { name: string | null; model: string | null; configured: boolean }
  maxPhotoMb: number
}

export interface TryOnResponse {
  resultUrl: string
  provider: string
  model: string
  garmentId: string
  durationMs: number
}

async function parseError(response: Response): Promise<never> {
  let message = `Request failed (${response.status}).`
  let code = 'HTTP_ERROR'
  try {
    const body = (await response.json()) as { error?: { code?: string; message?: string } }
    if (body.error?.message) message = body.error.message
    if (body.error?.code) code = body.error.code
  } catch {
    /* keep the generic message */
  }
  throw new ApiError(code, message)
}

export async function fetchHealth(signal?: AbortSignal): Promise<ProviderStatus & { maxPhotoMb: number }> {
  const response = await fetch('/api/health', { signal })
  if (!response.ok) await parseError(response)
  const body = (await response.json()) as HealthResponse
  return { ...body.provider, maxPhotoMb: body.maxPhotoMb }
}

export async function requestTryOn(
  personDataUrl: string,
  garmentId: string,
  signal?: AbortSignal,
): Promise<TryOnResponse> {
  const response = await fetch('/api/tryon', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ person: personDataUrl, garmentId }),
    signal,
  })

  if (!response.ok) await parseError(response)
  return (await response.json()) as TryOnResponse
}
