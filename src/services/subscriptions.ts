import api from './api'

export const subscriptionsService = {
  /** Public: available plans (limits/features parsed by the API). */
  async plans() {
    const { data } = await api.get('/subscriptions/plans')
    return data.data
  },

  /** Seller: current store subscription. */
  async mySubscription(storeId: string) {
    const { data } = await api.get('/subscriptions/me', { params: { storeId } })
    return data.data
  },

  async subscribe(storeId: string, planId: string, paymentMethod?: 'wallet' | 'paystack', couponCode?: string) {
    const { data } = await api.post('/subscriptions', { planId, paymentMethod, couponCode }, { params: { storeId } })
    return data.data
  },

  async cancel(storeId: string) {
    const { data } = await api.delete('/subscriptions', { params: { storeId } })
    return data.data
  },
}
