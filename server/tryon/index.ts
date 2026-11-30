import type { AppConfig } from '../config.js'
import { createFashnProvider } from './fashn.js'
import { createGeminiProvider } from './gemini.js'
import { createKolorsProvider } from './kolors.js'
import type { TryOnProvider } from './types.js'

export function createProvider(config: AppConfig): TryOnProvider | null {
  if (config.provider === 'kolors') {
    return createKolorsProvider({
      spaceUrl: config.kolors.spaceUrl,
      timeoutMs: config.requestTimeoutMs,
    })
  }

  if (config.provider === 'fashn') {
    return createFashnProvider({
      apiKey: config.fashn.apiKey,
      model: config.fashn.model,
      mode: config.fashn.mode,
      timeoutMs: config.requestTimeoutMs,
    })
  }

  if (config.provider === 'gemini') {
    return createGeminiProvider({
      apiKey: config.gemini.apiKey,
      model: config.gemini.model,
      timeoutMs: config.requestTimeoutMs,
    })
  }

  return null
}
