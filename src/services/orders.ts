import api from './api'

export interface CheckoutItem {
  productId: string
  variantId?: string
  qty: number
}

export interface CheckoutOptions {
  gateway?: 'PAYSTACK' | 'WALLET'
  currency?: string
  addressId?: string
  notes?: string
}

export interface CheckoutPayload {
  items: CheckoutItem[]
  gateway: 'PAYSTACK' | 'WALLET'
  currency: string
  addressId?: string
  notes?: string
}

export const ordersService = {
  async list(params?: { page?: number; limit?: number; status?: string }) {
    const { data } = await api.get('/orders/me', { params })
    return data.data ?? data
  },

  async myOrders() {
    const { data } = await api.get('/orders/me')
    return data.data ?? data
  },

  async merchantOrders(params?: { page?: number; limit?: number; status?: string }) {
    const { data } = await api.get('/orders/merchant', { params })
    return data.data ?? data
  },

  async merchantAnalytics() {
    const { data } = await api.get('/orders/merchant/analytics')
    return data.data ?? data
  },

  async get(id: string) {
    const { data } = await api.get(`/orders/${id}`)
    return data.data ?? data
  },

  async checkout(itemsOrPayload: CheckoutItem[] | CheckoutPayload, opts: CheckoutOptions = {}) {
    const payload: CheckoutPayload = Array.isArray(itemsOrPayload)
      ? {
          items: itemsOrPayload,
          gateway: opts.gateway || 'PAYSTACK',
          currency: opts.currency || 'GHS',
          addressId: opts.addressId,
          notes: opts.notes,
        }
      : itemsOrPayload
    const { data } = await api.post('/orders/checkout', payload)
    return data.data ?? data
  },

  async cancel(id: string, reason?: string) {
    const { data } = await api.patch(`/orders/${id}/cancel`, { reason })
    return data.data ?? data
  },

  async sellerList(params?: { page?: number; limit?: number; status?: string }) {
    const { data } = await api.get('/orders/merchant', { params })
    return data
  },

  async sellerUpdateStatus(orderId: string, status: string) {
    const { data } = await api.patch(`/orders/${orderId}/status`, { status })
    return data.data ?? data
  },

  async updateStatus(id: string, status: string, note?: string) {
    const { data } = await api.patch(`/orders/${id}/status`, { status, note })
    return data.data ?? data
  },
}
