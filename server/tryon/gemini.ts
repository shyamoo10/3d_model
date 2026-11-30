import { AppError } from '../lib/errors.js'
import { requestJson } from '../lib/http.js'
import type { GarmentCategory } from './types.js'
import type { TryOnInput, TryOnOutput, TryOnProvider } from './types.js'

/**
 * Gemini image editing fallback.
 *
 * Docs: https://ai.google.dev/gemini-api/docs/image-generation
 *   POST /v1beta/models/{model}:generateContent  -> candidates[].content.parts[].inlineData
 *
 * It is a general image model rather than a dedicated try-on model, so the fit
 * is instructed in the prompt. FASHN is the preferred provider.
 */

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; inlineData?: { mimeType?: string; data?: string } }> }
    finishReason?: string
  }>
  error?: { message?: string; status?: string }
}

const CATEGORY_HINT: Record<GarmentCategory, string> = {
  tops: 'an upper-body garment, so replace the top the person is wearing',
  bottoms: 'a lower-body garment, so replace the trousers or skirt the person is wearing',
  'one-pieces': 'a one-piece garment, so replace the whole outfit with this piece',
}

const buildPrompt = (category: GarmentCategory): string =>
  [
    'Virtual try-on task.',
    `Image 1 is the customer photo. Image 2 is a product photo of ${CATEGORY_HINT[category]}.`,
    'Produce a single photorealistic image of the same person wearing that exact garment.',
    "Preserve the person's face, hair, skin tone, body shape, pose, camera angle and background exactly.",
    'Match the garment colour, fabric, pattern and cut, and fit it naturally to the body with realistic folds, shadows and lighting.',
    'Do not add text, watermarks, extra accessories or other people.',
  ].join(' ')

export function createGeminiProvider(options: {
  apiKey?: string
  model: string
  timeoutMs: number
}): TryOnProvider {
  return {
    name: 'gemini',
    model: options.model,
    configured: Boolean(options.apiKey),
    async generate({ person, garment, category, signal }: TryOnInput): Promise<TryOnOutput> {
      if (!options.apiKey) {
        throw new AppError(
          'NOT_CONFIGURED',
          'No GEMINI_API_KEY is configured on the server, so try-on is unavailable.',
        )
      }

      const response = await requestJson<GeminiResponse>(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'x-goog-api-key': options.apiKey },
          body: {
            contents: [
              {
                role: 'user',
                parts: [
                  { text: buildPrompt(category) },
                  { inlineData: { mimeType: person.mimeType, data: person.base64 } },
                  { inlineData: { mimeType: garment.mimeType, data: garment.base64 } },
                ],
              },
            ],
            generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
          },
          timeoutMs: options.timeoutMs,
          signal,
          provider: 'Gemini',
        },
      )

      if (response.error?.message) {
        throw new AppError('PROVIDER_ERROR', `Gemini refused the request (${response.error.message}).`)
      }

      const parts = response.candidates?.[0]?.content?.parts ?? []
      const inline = parts.find((part) => part.inlineData?.data)
      if (!inline?.inlineData?.data) {
        const reason = response.candidates?.[0]?.finishReason
        throw new AppError(
          'PROVIDER_ERROR',
          `Gemini returned no image${reason ? ` (${reason})` : ''}. This can happen when the photo is filtered or too small.`,
        )
      }

      return {
        image: {
          base64: inline.inlineData.data,
          mimeType: inline.inlineData.mimeType ?? 'image/png',
        },
      }
    },
  }
}
