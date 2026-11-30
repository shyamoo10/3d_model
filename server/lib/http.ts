import { AppError } from './errors.js'

interface RequestOptions {
  method?: 'GET' | 'POST'
  headers?: Record<string, string>
  body?: unknown
  timeoutMs: number
  signal?: AbortSignal
  provider: string
}

export async function requestJson<T>(url: string, options: RequestOptions): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(new Error('timeout')), options.timeoutMs)
  const onAbort = () => controller.abort(options.signal?.reason)
  options.signal?.addEventListener('abort', onAbort, { once: true })

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    })

    const text = await response.text()
    let parsed: unknown = null
    if (text) {
      try {
        parsed = JSON.parse(text)
      } catch {
        parsed = null
      }
    }

    if (!response.ok) {
      throw new AppError(
        'PROVIDER_ERROR',
        `${options.provider} request failed (${response.status}).`,
        typeof parsed === 'object' && parsed !== null
          ? JSON.stringify(parsed).slice(0, 800)
          : text.slice(0, 800),
      )
    }

    if (parsed === null) {
      throw new AppError('PROVIDER_ERROR', `${options.provider} returned an unreadable response.`)
    }

    return parsed as T
  } catch (error) {
    if (error instanceof AppError) throw error
    if (controller.signal.aborted) {
      throw new AppError('TIMEOUT', `${options.provider} did not answer in time.`)
    }
    throw new AppError(
      'PROVIDER_ERROR',
      `${options.provider} could not be reached.`,
      error instanceof Error ? error.message : String(error),
    )
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener('abort', onAbort)
  }
}

export async function fetchImageAsPayload(
  url: string,
  provider: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<{ base64: string; mimeType: string }> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: signal ?? controller.signal })
    if (!response.ok) {
      throw new AppError('PROVIDER_ERROR', `${provider} result image could not be downloaded.`)
    }
    const mimeType = response.headers.get('content-type')?.split(';')[0] ?? 'image/jpeg'
    const bytes = Buffer.from(await response.arrayBuffer())
    return { base64: bytes.toString('base64'), mimeType }
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError('PROVIDER_ERROR', `${provider} result image could not be downloaded.`)
  } finally {
    clearTimeout(timeout)
  }
}
