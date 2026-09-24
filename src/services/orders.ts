import api from './api'

export interface CreateOrderPayload {
  storeId: string
  items: Array<{ productId: string; variantId?: string; quantity: number }>
  shippingAddress: {
    street: string
    city: string
    region: string
    country: string
    phone: string
  }
  notes?: string
}

export interface CheckoutPayload {
  items: Array<{ productId: string; variantId?: string; qty: number }>
  gateway: 'PAYSTACK' | 'WALLET'
  currency: string
  addressId?: string
  notes?: string
}

export const ordersService = {
  async list(params?: { page?: number; limit?: number; status?: string }) {
    const { data } = await api.get('/orders/me', { params })
    return data
  },

  async get(id: string) {
    const { data } = await api.get(`/orders/${id}`)
    return data.data
  },

  async create(payload: CreateOrderPayload) {
    const { data } = await api.post('/orders', payload)
    return data.data
  },

  async checkout(payload: CheckoutPayload) {
    const { data } = await api.post('/orders/checkout', payload)
    return data
  },

  async cancel(id: string, reason?: string) {
    const { data } = await api.patch(`/orders/${id}/cancel`, { reason })
    return data.data
  },

  async sellerList(params?: { page?: number; limit?: number; status?: string }) {
    const { data } = await api.get('/orders/merchant', { params })
    return data
  },

  async sellerUpdateStatus(orderId: string, status: string) {
    const { data } = await api.patch(`/orders/${orderId}/status`, { status })
    return data
  },
}
