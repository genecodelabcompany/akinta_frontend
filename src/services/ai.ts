import type { AxiosRequestConfig } from 'axios'
import backendApi from './api'

/**
 * KINTA AI client.
 *
 * All AI calls go through the KINTA backend, never to the provider directly:
 *  • provider API keys stay server-side (no `VITE_*` secret in the bundle)
 *  • the backend applies model selection, retries, a hard deadline and logging
 *  • every environment (dev/staging/prod) therefore behaves identically
 *
 * Generation requests are slow by nature (5–30s), so they use their own timeout
 * instead of the default 20s API timeout, which previously surfaced as
 * "timeout of 20000ms exceeded" on the AI tools page.
 */

const AI_TIMEOUT_MS = Number(import.meta.env.VITE_AI_TIMEOUT_MS) || 90_000

/* ── Shared helpers ───────────────────────────────────────────────────────── */

export interface AiErrorInfo {
  code: string
  message: string
  retryable: boolean
}

/** Normalise any AI failure into an actionable message for the UI. */
export function describeAiError(error: unknown): AiErrorInfo {
  const err = error as any
  const code: string | undefined = err?.response?.data?.error?.code
  const serverMessage: string | undefined = err?.response?.data?.error?.message

  if (err?.code === 'ECONNABORTED' || /timeout of \d+ms exceeded/i.test(err?.message ?? '')) {
    return {
      code: 'AI_TIMEOUT',
      message:
        'The AI is taking longer than usual. Please try again — long generations can take up to a minute.',
      retryable: true,
    }
  }

  if (code === 'AI_NOT_CONFIGURED') {
    return {
      code,
      message:
        serverMessage || 'AI is not configured on the server. An administrator must set OPENROUTER_API_KEY.',
      retryable: false,
    }
  }

  if (code === 'AI_RATE_LIMITED') {
    return {
      code,
      message: serverMessage || 'The AI provider is rate-limited. Please retry in a few seconds.',
      retryable: true,
    }
  }

  if (code === 'AI_UNAVAILABLE' || code === 'AI_PROVIDER_ERROR') {
    return {
      code,
      message: serverMessage || 'The AI provider is temporarily unavailable. Please try again shortly.',
      retryable: true,
    }
  }

  if (err?.response?.status === 401 || err?.response?.status === 403) {
    return { code: 'UNAUTHORIZED', message: 'Your session expired. Please sign in again.', retryable: false }
  }

  return {
    code: code ?? 'AI_ERROR',
    message: serverMessage ?? err?.message ?? 'Something went wrong. Please try again.',
    retryable: true,
  }
}

async function aiPost<T = any>(
  path: string,
  body: Record<string, unknown>,
  config: AxiosRequestConfig = {},
) {
  const res = await backendApi.post(path, body, { timeout: AI_TIMEOUT_MS, ...config })
  return res.data?.data ?? res.data
}

/** Pull the first non-empty string out of a response payload. */
function pickText(data: any, keys: string[]): string {
  for (const key of keys) {
    const value = data?.[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  if (typeof data === 'string') return data
  // Nested chat shape: { sessionId, message: { content } }
  if (typeof data?.message?.content === 'string') return data.message.content
  return ''
}

/* ── Provider health ──────────────────────────────────────────────────────── */

export interface AiProviderHealth {
  status: string
  message: string
  provider: { name: string; enabled: boolean; fallbackModel: string; deadlineMs: number }
  models: Record<string, string>
  ping?: { ok: boolean; model?: string; latencyMs: number; reply?: string; error?: string } | null
}

/* ── Public API ───────────────────────────────────────────────────────────── */

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

export const aiService = {
  /** Is the server-side AI provider configured and reachable? */
  async getHealth(ping = false): Promise<AiProviderHealth> {
    const res = await backendApi.get('/ai/health', {
      params: ping ? { ping: 'true' } : {},
      timeout: AI_TIMEOUT_MS,
    })
    return res.data?.data ?? res.data
  },

  async generateDescription(
    productName: string,
    attributes: string,
    tone = 'professional',
  ): Promise<string> {
    const data = await aiPost('/ai/generate/description', {
      productName,
      // `attributes` is @IsNotEmpty() in the backend DTO — send a placeholder when blank.
      attributes: attributes || 'N/A',
      tone,
    })
    return pickText(data, ['description', 'text'])
  },

  async generateAdCopy(
    productName: string,
    platform: string,
    targetAudience?: string,
  ): Promise<string> {
    const data = await aiPost('/ai/generate/ad-copy', {
      productName,
      platform,
      ...(targetAudience ? { targetAudience } : {}),
    })
    return pickText(data, ['adCopy', 'text', 'copy'])
  },

  async chat(message: string, _history: ChatMessage[] = []): Promise<string> {
    // The backend persists the conversation per user, so history is server-side.
    const data = await aiPost('/ai/chat', { message })
    const reply = pickText(data, ['reply', 'text'])
    return reply || 'No response from the AI. Please try again.'
  },

  async recommend(context: string) {
    const { data } = await api.post('/ai/generate/recommendations', { context })
    return data.data as { recommendations: string }
  },

  async trends(category: string) {
    const { data } = await api.post('/ai/generate/trends', { category })
    return data.data as { analysis: string }
  },

  async pricing(payload: { productName: string; cost?: number; currentPrice?: number; currency?: string }) {
    const { data } = await api.post('/ai/generate/pricing', payload)
    return data.data as { suggestion: string }
  },

  async translate(text: string, targetLang = 'en') {
    const { data } = await api.post('/ai/translate', { text, targetLang })
    return data.data as { original: string; translated: string; detectedLanguage: string }
  },

  async getRecommendations(customerContext: string): Promise<string> {
    const data = await aiPost('/ai/generate/recommendations', { context: customerContext })
    return pickText(data, ['recommendations', 'text'])
  },

  async analyzeTrends(category: string): Promise<string> {
    const data = await aiPost('/ai/generate/trends', { category })
    return pickText(data, ['analysis', 'text'])
  },

  async optimizePricing(
    productName: string,
    costPrice: number,
    currentPrice: number,
    currency = 'GHS',
  ): Promise<string> {
    const data = await aiPost('/ai/generate/pricing', {
      productName,
      cost: costPrice,
      currentPrice,
      currency,
    })
    return pickText(data, ['suggestion', 'recommendation', 'text'])
  },

  /** SEO tags for a product (used by the products page). */
  async generateTags(productName: string, category: string, description = ''): Promise<string[]> {
    const data = await aiPost('/ai/generate/tags', { productName, category, description })
    return Array.isArray(data?.tags) ? data.tags : []
  },
}

export default aiService
