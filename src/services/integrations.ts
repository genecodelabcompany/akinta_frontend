import api from './api'

/**
 * Admin → API & Webhooks → Integrations.
 *
 * Backend: `src/modules/integrations`. Secret values are write-only: the API
 * returns masked hints (`••••••••abcd`) and never the stored plaintext.
 */

export type IntegrationCategory =
  | 'PAYMENTS' | 'AI' | 'SOURCING' | 'MESSAGING' | 'TRANSLATION'
  | 'OCR' | 'STORAGE' | 'EMAIL' | 'MAPS' | 'LOGISTICS'

export type IntegrationStatus =
  | 'CONNECTED' | 'DEGRADED' | 'ERROR' | 'DISABLED' | 'NOT_CONFIGURED'

export interface IntegrationStats {
  requestsToday: number
  failuresToday: number
  errorCount: number
  avgLatencyMs: number | null
  lastWebhookReceivedAt: string | null
}

export interface Integration {
  id: string
  key: string
  name: string
  description: string
  category: IntegrationCategory
  provider: string
  environment: string
  isEnabled: boolean
  status: IntegrationStatus
  configured: boolean
  baseUrl: string | null
  config: Record<string, unknown>
  /** field → masked value, e.g. `••••••••abcd` */
  credentials: Record<string, string>
  missingSecrets: string[]
  requiredSecrets: string[]
  optionalConfig: string[]
  docsUrl: string | null
  setupHint: string | null
  lastSuccessAt: string | null
  lastFailureAt: string | null
  lastError: string | null
  latencyMs: number | null
  stats: IntegrationStats
  createdAt: string
  updatedAt: string
}

export interface IntegrationLog {
  id: string
  operation: string
  success: boolean
  statusCode: number | null
  latencyMs: number | null
  endpoint: string | null
  method: string | null
  requestId: string | null
  errorCode: string | null
  errorMessage: string | null
  actorId: string | null
  createdAt: string
}

export interface IntegrationHealthSummary {
  environment: string
  totals: {
    integrations: number
    connected: number
    notConfigured: number
    errors: number
    disabled: number
    requestsToday: number
    failuresToday: number
    lastWebhookReceivedAt: string | null
  }
  integrations: {
    id: string
    key: string
    name: string
    category: string
    provider: string
    environment: string
    isEnabled: boolean
    status: IntegrationStatus
    configured: boolean
    latencyMs: number | null
    lastSuccessAt: string | null
    lastFailureAt: string | null
    lastError: string | null
  }[]
}

export interface TestConnectionResult {
  integrationId: string
  key: string
  provider: string
  available: boolean
  status: IntegrationStatus
  message: string
  latencyMs?: number
  statusCode?: number
  details?: Record<string, unknown>
  testedAt: string
}

export interface IntegrationCatalogEntry {
  key: string
  name: string
  description: string
  category: IntegrationCategory
  provider: string
  defaultBaseUrl: string
  platform: string | null
  docsUrl: string | null
  secrets: { field: string; label: string; env: string | null }[]
  config: { field: string; label: string; env: string | null; default: string | null }[]
}

export interface CreateIntegrationPayload {
  key: string
  name: string
  category: IntegrationCategory
  provider: string
  environment?: string
  baseUrl?: string
  config?: Record<string, unknown>
  secrets?: Record<string, string>
  isEnabled?: boolean
}

export interface UpdateIntegrationPayload {
  name?: string
  provider?: string
  environment?: string
  baseUrl?: string
  config?: Record<string, unknown>
  /** Rotation — only the fields being changed. */
  secrets?: Record<string, string>
  isEnabled?: boolean
}

export const integrationService = {
  async list(params: { category?: string; enabled?: boolean } = {}): Promise<Integration[]> {
    const { data } = await api.get('/admin/integrations', {
      params: {
        ...(params.category ? { category: params.category } : {}),
        ...(params.enabled === undefined ? {} : { enabled: String(params.enabled) }),
      },
    })
    return data.data
  },

  async health(): Promise<IntegrationHealthSummary> {
    const { data } = await api.get('/admin/integrations/health')
    return data.data
  },

  async catalog(): Promise<IntegrationCatalogEntry[]> {
    const { data } = await api.get('/admin/integrations/catalog')
    return data.data
  },

  async get(idOrKey: string): Promise<Integration> {
    const { data } = await api.get(`/admin/integrations/${idOrKey}`)
    return data.data
  },

  async create(payload: CreateIntegrationPayload): Promise<Integration> {
    const { data } = await api.post('/admin/integrations', payload)
    return data.data
  },

  async update(idOrKey: string, payload: UpdateIntegrationPayload): Promise<Integration> {
    const { data } = await api.patch(`/admin/integrations/${idOrKey}`, payload)
    return data.data
  },

  /** Rotate credentials (write-only). An empty string clears a field. */
  async rotateCredentials(idOrKey: string, secrets: Record<string, string>): Promise<Integration> {
    const { data } = await api.put(`/admin/integrations/${idOrKey}/credentials`, { secrets })
    return data.data
  },

  async remove(idOrKey: string): Promise<void> {
    await api.delete(`/admin/integrations/${idOrKey}`)
  },

  /** Safe, read-only provider probe. Never touches production data. */
  async test(idOrKey: string): Promise<TestConnectionResult> {
    const { data } = await api.post(`/admin/integrations/${idOrKey}/test`)
    return data.data
  },

  async enable(idOrKey: string): Promise<Integration> {
    const { data } = await api.post(`/admin/integrations/${idOrKey}/enable`)
    return data.data
  },

  async disable(idOrKey: string): Promise<Integration> {
    const { data } = await api.post(`/admin/integrations/${idOrKey}/disable`)
    return data.data
  },

  /**
   * Paginated request/error log. The backend paginates `items`/`total`, which the
   * response interceptor flattens: rows arrive in `data`, totals in `meta`.
   */
  async logs(
    idOrKey: string,
    params: { page?: number; limit?: number; operation?: string; success?: boolean } = {},
  ): Promise<{ items: IntegrationLog[]; total: number }> {
    const res = await api.get(`/admin/integrations/${idOrKey}/logs`, {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        ...(params.operation ? { operation: params.operation } : {}),
        ...(params.success === undefined ? {} : { success: String(params.success) }),
      },
    })
    return { items: res.data.data as IntegrationLog[], total: res.data.meta?.total ?? 0 }
  },
}

export default integrationService
