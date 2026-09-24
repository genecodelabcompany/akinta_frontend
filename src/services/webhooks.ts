import api from './api'

/**
 * Admin → API & Webhooks → Webhooks.
 *
 * Backend: `src/modules/webhooks`. Signing secrets are write-only (returned
 * masked, or once at creation). Deliveries carry the real HTTP response code,
 * body and the exponential-backoff state.
 */

export type WebhookProvider = 'PAYSTACK' | 'WHATSAPP' | 'INTERNAL' | 'CUSTOM'
export type DeliveryStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'RETRYING' | 'DEAD'

export interface WebhookEndpoint {
  id: string
  name: string
  provider: WebhookProvider | string
  url: string
  events: string[]
  active: boolean
  description: string | null
  /** Masked secret — or the full value ONCE, immediately after creation. */
  secretMasked: string | null
  createdAt: string
  updatedAt: string
  stats: {
    total: number
    success: number
    failed: number
    pending: number
    lastDeliveryAt: string | null
    lastResponseCode: number | null
  }
}

export interface WebhookDelivery {
  id: string
  webhookEndpointId: string
  event: string
  payload: Record<string, unknown>
  status: DeliveryStatus | string
  responseCode: number | null
  responseBody: string | null
  attempts: number
  maxAttempts: number
  lastAttemptAt: string | null
  nextRetryAt: string | null
  error: string | null
  durationMs: number | null
  createdAt: string
}

export interface InboundWebhookEvent {
  id: string
  provider: string
  eventId: string
  eventType: string
  processed: boolean
  processedAt: string | null
  error: string | null
  receivedAt: string
}

export interface WebhookTestResult {
  endpoint: { id: string; name: string; url: string }
  request: { method: string; url: string; headers: Record<string, string>; body: unknown }
  response: { status: number | null; body: string | null; latencyMs: number }
  success: boolean
  testedAt: string
}

export interface CreateWebhookPayload {
  name: string
  provider: WebhookProvider | string
  url: string
  secret?: string
  events?: string[]
  description?: string
  active?: boolean
}

export interface UpdateWebhookPayload {
  name?: string
  provider?: string
  url?: string
  secret?: string
  events?: string[]
  description?: string
  active?: boolean
}

/** Events the platform publishes (see backend docs/INTEGRATIONS_WEBHOOKS.md). */
export const WEBHOOK_EVENTS = [
  'order.created',
  'payment.successful',
  'escrow.held',
  'order.shipped',
  'order.delivered',
  'escrow.released',
  'refund.approved',
  'payout.available',
  'seller.approved',
  'sourcing.complete',
  'referral.reward',
] as const

export const webhookService = {
  async list(params: { provider?: string; active?: boolean } = {}): Promise<WebhookEndpoint[]> {
    const { data } = await api.get('/admin/webhooks', {
      params: {
        ...(params.provider ? { provider: params.provider } : {}),
        ...(params.active === undefined ? {} : { active: String(params.active) }),
      },
    })
    return data.data
  },

  async get(id: string): Promise<WebhookEndpoint> {
    const { data } = await api.get(`/admin/webhooks/${id}`)
    return data.data
  },

  async create(payload: CreateWebhookPayload): Promise<WebhookEndpoint> {
    const { data } = await api.post('/admin/webhooks', payload)
    return data.data
  },

  async update(id: string, payload: UpdateWebhookPayload): Promise<WebhookEndpoint> {
    const { data } = await api.patch(`/admin/webhooks/${id}`, payload)
    return data.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/admin/webhooks/${id}`)
  },

  /** Send a signed test event synchronously and show the raw response. */
  async test(
    id: string,
    event: string,
    payload?: Record<string, unknown>,
  ): Promise<WebhookTestResult> {
    const { data } = await api.post(`/admin/webhooks/${id}/test`, {
      event,
      ...(payload ? { payload } : {}),
    })
    return data.data
  },

  async enable(id: string): Promise<WebhookEndpoint> {
    const { data } = await api.post(`/admin/webhooks/${id}/enable`)
    return data.data
  },

  async disable(id: string): Promise<WebhookEndpoint> {
    const { data } = await api.post(`/admin/webhooks/${id}/disable`)
    return data.data
  },

  /** Delivery history. Rows arrive in `data`, the total in `meta.total`. */
  async deliveries(
    id: string,
    params: { page?: number; limit?: number; status?: string; event?: string } = {},
  ): Promise<{ items: WebhookDelivery[]; total: number }> {
    const res = await api.get(`/admin/webhooks/${id}/deliveries`, {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        ...(params.status ? { status: params.status } : {}),
        ...(params.event ? { event: params.event } : {}),
      },
    })
    return { items: res.data.data as WebhookDelivery[], total: res.data.meta?.total ?? 0 }
  },

  async delivery(deliveryId: string): Promise<WebhookDelivery> {
    const { data } = await api.get(`/admin/webhooks/deliveries/${deliveryId}`)
    return data.data
  },

  /** Retry a failed delivery immediately (bypasses the backoff timer). */
  async retry(deliveryId: string): Promise<WebhookDelivery> {
    const { data } = await api.post(`/admin/webhooks/deliveries/${deliveryId}/retry`)
    return data.data
  },

  /** Publish an event to every endpoint subscribed to it. */
  async dispatch(event: string, payload: Record<string, unknown>, provider?: string) {
    const { data } = await api.post('/admin/webhooks/dispatch', {
      event,
      payload,
      ...(provider ? { provider } : {}),
    })
    return data.data as { dispatched: number; deliveries: string[]; message?: string }
  },

  /** Verified + deduplicated inbound provider events. */
  async events(
    params: { provider?: string; processed?: boolean; page?: number; limit?: number } = {},
  ): Promise<{ items: InboundWebhookEvent[]; total: number }> {
    const res = await api.get('/admin/webhooks/events', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        ...(params.provider ? { provider: params.provider } : {}),
        ...(params.processed === undefined ? {} : { processed: String(params.processed) }),
      },
    })
    return { items: res.data.data as InboundWebhookEvent[], total: res.data.meta?.total ?? 0 }
  },
}

export default webhookService
