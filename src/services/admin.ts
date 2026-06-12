import api from './api'

export const adminService = {
  async dashboard() {
    const { data } = await api.get('/admin/dashboard')
    return data.data
  },
  async sellers() {
    const { data } = await api.get('/admin/sellers')
    return data.data
  },
  async orders() {
    const { data } = await api.get('/admin/orders')
    return data.data
  },
  async transactions() {
    const { data } = await api.get('/admin/transactions')
    return data.data
  },
  async disputes() {
    const { data } = await api.get('/admin/disputes')
    return data.data
  },
  async customers() {
    const { data } = await api.get('/admin/customers')
    return data.data
  },
  async riders() {
    const { data } = await api.get('/admin/riders')
    return data.data
  },
  async products() {
    const { data } = await api.get('/admin/products')
    return data.data
  },
  async logistics() {
    const { data } = await api.get('/admin/logistics')
    return data.data
  },
  async sourcing() {
    const { data } = await api.get('/admin/sourcing')
    return data.data
  },
  async promotions() {
    const { data } = await api.get('/admin/promotions')
    return data.data
  },
  async createPromotion(payload: { code: string; name: string; type: string; value: number; minOrderAmt?: number; maxUses?: number; validFrom?: string; validUntil?: string; isActive?: boolean }) {
    const { data } = await api.post('/admin/promotions', payload)
    return data.data
  },
  async togglePromotion(id: string, isActive: boolean) {
    const { data } = await api.patch(`/admin/promotions/${id}`, { isActive })
    return data.data
  },
  async subscriptions() {
    const { data } = await api.get('/admin/subscriptions')
    return data.data // { subscriptions, plans }
  },
  async settings() {
    const { data } = await api.get('/admin/settings')
    return data.data
  },
  async updateSetting(key: string, value: any) {
    const { data } = await api.patch(`/admin/settings/${key}`, { value })
    return data.data
  },
  async tickets() {
    const { data } = await api.get('/admin/tickets')
    return data.data
  },
  async audit() {
    const { data } = await api.get('/admin/audit')
    return data.data
  },
  async analytics() {
    const { data } = await api.get('/admin/analytics')
    return data.data
  },
  async integrations() {
    const { data } = await api.get('/admin/integrations')
    return data.data
  },
  async staff() {
    const { data } = await api.get('/admin/staff')
    return data.data
  },
  async createStaff(payload: { email: string; firstName: string; lastName: string; permissions: string[]; password?: string }) {
    const { data } = await api.post('/admin/staff', payload)
    return data.data
  },
  async updateStaffPermissions(userId: string, permissions: string[]) {
    const { data } = await api.patch(`/admin/staff/${userId}/permissions`, { permissions })
    return data.data
  },

  /** Create / invite a seller account. Returns a temp password if none was given. */
  async inviteSeller(payload: { email: string; firstName: string; lastName: string; phone?: string; password?: string }) {
    const { data } = await api.post('/admin/sellers', payload)
    return data.data
  },

  /** Approve / verify a store. */
  async verifyStore(storeId: string) {
    const { data } = await api.post(`/stores/${storeId}/verify`, {})
    return data.data
  },

  /** Resolve a dispute (RESOLVED_BUYER → refund, RESOLVED_SELLER → release). */
  async resolveDispute(disputeId: string, resolutionStatus: string, resolutionNotes: string) {
    const { data } = await api.post(`/escrow/disputes/${disputeId}/resolve`, { resolutionStatus, resolutionNotes })
    return data.data
  },
}
