import api from './api'

export interface EscrowTxn {
  id: string
  orderId: string
  buyerId: string
  sellerId: string
  totalAmount: number | string
  sellerNetAmount: number | string
  commissionAmount: number | string
  referralReward: number | string
  deliveryMargin: number | string
  status: 'HELD' | 'RELEASED' | 'REFUNDED' | 'DISPUTED' | 'PARTIALLY_RELEASED' | 'CANCELLED'
  heldAt: string
  releasedAt?: string | null
  refundedAt?: string | null
  notes?: string | null
  order?: {
    orderNumber: string
    currency: string
    status: string
    items?: Array<{ product?: { name: string } }>
    buyer?: { firstName: string; lastName: string }
  }
}

export interface Dispute {
  id: string
  orderId: string
  raisedById: string
  reason: string
  description: string
  status: string
  resolution?: string | null
  createdAt: string
}

export const escrowService = {
  async getSellerEscrow(): Promise<EscrowTxn[]> {
    const { data } = await api.get('/escrow/me')
    return data.data ?? []
  },

  async myEscrow(): Promise<EscrowTxn[]> {
    const { data } = await api.get('/escrow/me')
    return data.data ?? []
  },

  async getBuyerEscrow(): Promise<EscrowTxn[]> {
    const { data } = await api.get('/escrow/buyer')
    return data.data ?? []
  },

  async allEscrow(): Promise<EscrowTxn[]> {
    const { data } = await api.get('/escrow/admin')
    return data.data ?? []
  },

  async confirmDelivery(orderId: string): Promise<{ message: string; escrow: EscrowTxn }> {
    const { data } = await api.post(`/escrow/${orderId}/confirm-delivery`)
    return data.data ?? data
  },

  async release(orderId: string, notes?: string) {
    const { data } = await api.post(`/escrow/${orderId}/release`, { notes })
    return data.data ?? data
  },

  async refund(orderId: string, reason?: string) {
    const { data } = await api.post(`/escrow/${orderId}/refund`, { reason })
    return data.data ?? data
  },

  async openDispute(payload: { orderId: string; reason: string; description: string; evidence?: string[] }): Promise<Dispute> {
    const { data } = await api.post('/escrow/disputes', payload)
    return data.data ?? data
  },

  async resolveDispute(disputeId: string, payload: { resolutionStatus: string; resolutionNotes: string }) {
    const { data } = await api.post(`/escrow/disputes/${disputeId}/resolve`, payload)
    return data.data ?? data
  },
}
