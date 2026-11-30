export type GarmentCategory = 'tops' | 'bottoms' | 'one-pieces'

export interface Garment {
  id: string
  name: string
  category: GarmentCategory
  price: string
  image: string
  note: string
}

export interface PersonPhoto {
  dataUrl: string
  name: string
  width: number
  height: number
}

export interface TryOnRender {
  url: string
  garmentId: string
  provider: string
  durationMs: number
}

export type FitStatus = 'idle' | 'fitting' | 'error'

export interface ProviderStatus {
  name: string | null
  model: string | null
  configured: boolean
}

export const CATEGORY_LABEL: Record<GarmentCategory, string> = {
  tops: 'Top',
  bottoms: 'Bottom',
  'one-pieces': 'One-piece',
}
