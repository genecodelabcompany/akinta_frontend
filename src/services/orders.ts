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

export const ordersService = {
  /** Buyer: own order history. */
  async myOrders() {
    const { data } = await api.get('/orders/me')
    return data.data
  },

  /** Seller: orders placed against the seller's store. */
  async merchantOrders() {
    const { data } = await api.get('/orders/merchant')
    return data.data
  },
  async merchantAnalytics() {
    const { data } = await api.get('/orders/merchant/analytics')
    return data.data
  },

  async get(id: string) {
    const { data } = await api.get(`/orders/${id}`)
    return data.data
  },

  /** Buyer: checkout the cart (creates split orders + initializes payment). */
  async checkout(items: CheckoutItem[], opts: CheckoutOptions = {}) {
    const { data } = await api.post('/orders/checkout', {
      items,
      gateway: opts.gateway || 'PAYSTACK',
      currency: opts.currency || 'GHS',
      addressId: opts.addressId,
      notes: opts.notes,
    })
    return data.data
  },

  /** Seller/Admin: advance order status. */
  async updateStatus(id: string, status: string, note?: string) {
    const { data } = await api.patch(`/orders/${id}/status`, { status, note })
    return data.data
  },
}
