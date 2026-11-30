export type GarmentCategory = 'tops' | 'bottoms' | 'one-pieces'

export interface ImagePayload {
  /** Raw base64, no data-URL prefix. */
  base64: string
  mimeType: string
}

export interface TryOnInput {
  person: ImagePayload
  garment: ImagePayload
  category: GarmentCategory
  signal?: AbortSignal
}

export interface TryOnOutput {
  image: ImagePayload
  /** Provider-side job id, useful when debugging a bad render. */
  jobId?: string
}

export interface TryOnProvider {
  readonly name: string
  readonly model: string
  readonly configured: boolean
  generate(input: TryOnInput): Promise<TryOnOutput>
}
