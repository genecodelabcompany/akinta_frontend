import api from './api'

export const escrowService = {
  /** Seller: escrow holdings (HELD / DISPUTED) awaiting release. */
  async myEscrow() {
    const { data } = await api.get('/escrow/me')
    return data.data
  },

  /** Admin: all escrow transactions. */
  async allEscrow() {
    const { data } = await api.get('/escrow/admin')
    return data.data
  },

  async release(orderId: string, notes?: string) {
    const { data } = await api.post(`/escrow/${orderId}/release`, { notes })
    return data.data
  },

  async refund(orderId: string, reason?: string) {
    const { data } = await api.post(`/escrow/${orderId}/refund`, { reason })
    return data.data
  },

  async openDispute(payload: { orderId: string; reason: string; description: string; evidence?: string[] }) {
    const { data } = await api.post('/escrow/disputes', payload)
    return data.data
  },

  async resolveDispute(disputeId: string, payload: { resolutionStatus: string; resolutionNotes: string }) {
    const { data } = await api.post(`/escrow/disputes/${disputeId}/resolve`, payload)
    return data.data
  },
}
