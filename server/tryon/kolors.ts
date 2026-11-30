import { AppError } from '../lib/errors.js'
import { createGradioSession } from './gradio.js'
import type { TryOnInput, TryOnOutput, TryOnProvider } from './types.js'

/**
 * Free, keyless try-on through the public Kolors Virtual Try-On Space.
 *
 * It is the default provider because it needs no account and no credit card:
 * the Space runs the model on Hugging Face's hardware and returns a rendered
 * image. It is a shared, community-funded endpoint, so requests can queue or
 * be refused when it is busy — the trade-off for costing nothing.
 *
 * Space: https://huggingface.co/spaces/Kwai-Kolors/Kolors-Virtual-Try-On
 */

/** Dependency index of the Space's `tryon(person, garment, seed, randomize)` handler. */
const TRYON_DEPENDENCY = 2

const MAX_SEED = 2_147_483_647

/** Attempts per render; the second only runs when the first was refused. */
const ATTEMPTS = 2

export function createKolorsProvider(options: {
  spaceUrl: string
  timeoutMs: number
}): TryOnProvider {
  return {
    name: 'kolors',
    model: 'Kwai-Kolors Virtual Try-On (free Hugging Face Space)',
    configured: true,

    async generate({ person, garment, signal }: TryOnInput): Promise<TryOnOutput> {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(new Error('timeout')), options.timeoutMs)
      const forwardAbort = () => controller.abort(signal?.reason)
      signal?.addEventListener('abort', forwardAbort, { once: true })

      try {
        const session = createGradioSession({
          baseUrl: options.spaceUrl,
          label: 'The free try-on service',
          signal: controller.signal,
        })

        const [personFile, garmentFile] = await Promise.all([
          session.upload(person, 'person'),
          session.upload(garment, 'garment'),
        ])

        // A shared Space occasionally refuses a perfectly valid pair (busy
        // worker, dropped task). One fresh attempt usually renders.
        let outputs: Awaited<ReturnType<typeof session.run>> = []
        for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
          try {
            outputs = await session.run(TRYON_DEPENDENCY, [
              personFile,
              garmentFile,
              Math.floor(Math.random() * MAX_SEED),
              false,
            ])
            break
          } catch (error) {
            if (attempt === ATTEMPTS || controller.signal.aborted) throw error
          }
        }

        const result = outputs.find((file) => file.path || file.url)
        if (!result) {
          throw new AppError(
            'PROVIDER_ERROR',
            'The free try-on service returned no image. Try a full-body photo with good lighting.',
          )
        }

        const image = await session.download(result)
        return { image, jobId: result.path }
      } catch (error) {
        if (error instanceof AppError) throw error
        if (controller.signal.aborted) {
          if (signal?.aborted) {
            throw new AppError('TIMEOUT', 'The try-on request was cancelled.')
          }
          throw new AppError(
            'TIMEOUT',
            'The free try-on service did not finish in time. It is shared, so busy periods are slow — try again in a minute.',
          )
        }
        throw new AppError(
          'PROVIDER_ERROR',
          'The free try-on service could not be reached.',
          error instanceof Error ? error.message : String(error),
        )
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', forwardAbort)
      }
    },
  }
}
