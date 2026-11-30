export type ProviderName = 'kolors' | 'fashn' | 'gemini'
export type FashnMode = 'performance' | 'balanced' | 'quality'

export interface AppConfig {
  port: number
  /** Selected provider, or null when the requested one is unusable. */
  provider: ProviderName | null
  requestTimeoutMs: number
  /** Largest decoded person photo we accept, in bytes. */
  maxPersonBytes: number
  fashn: {
    apiKey?: string
    model: string
    mode: FashnMode
  }
  gemini: {
    apiKey?: string
    model: string
  }
  kolors: {
    /** Public Space that renders the try-on; needs no key. */
    spaceUrl: string
  }
}

const positiveInt = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback
}

const asMode = (value: string | undefined): FashnMode =>
  value === 'performance' || value === 'quality' || value === 'balanced' ? value : 'balanced'

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const fashnKey = env.FASHN_API_KEY?.trim() || undefined
  const geminiKey = env.GEMINI_API_KEY?.trim() || undefined
  const requested = env.TRYON_PROVIDER?.trim().toLowerCase()

  // Explicit choice wins, then a paid key if one exists, otherwise the free
  // keyless Space so the app works out of the box.
  let provider: ProviderName = 'kolors'
  if (requested === 'fashn' || requested === 'gemini' || requested === 'kolors') {
    provider = requested
  } else if (fashnKey) {
    provider = 'fashn'
  } else if (geminiKey) {
    provider = 'gemini'
  }

  return {
    port: positiveInt(env.PORT, 8787),
    provider,
    // The free Space queues behind other people, so it needs a longer budget.
    requestTimeoutMs: positiveInt(
      env.TRYON_TIMEOUT_MS,
      provider === 'kolors' ? 240_000 : 120_000,
    ),
    maxPersonBytes: positiveInt(env.MAX_PHOTO_MB, 12) * 1024 * 1024,
    fashn: {
      apiKey: fashnKey,
      model: env.FASHN_MODEL?.trim() || 'tryon-v1.6',
      mode: asMode(env.FASHN_MODE),
    },
    gemini: {
      apiKey: geminiKey,
      model: env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash-image',
    },
    kolors: {
      spaceUrl:
        env.KOLORS_SPACE_URL?.trim() ||
        'https://kwai-kolors-kolors-virtual-try-on.hf.space',
    },
  }
}
