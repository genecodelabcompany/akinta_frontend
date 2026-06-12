import api from './api'

// Placeholder proof image until in-app photo upload is wired (Phase 7).
const PLACEHOLDER_PROOF = 'https://kinta.africa/proof.jpg'

export const logisticsService = {
  async availableJobs() {
    const { data } = await api.get('/logistics/jobs')
    return data.data
  },

  async myJobs() {
    const { data } = await api.get('/logistics/my-jobs')
    return data.data
  },

  async accept(jobId: string) {
    const { data } = await api.post(`/logistics/jobs/${jobId}/accept`, {})
    return data.data
  },

  async pickup(jobId: string, pickupProof = PLACEHOLDER_PROOF) {
    const { data } = await api.post(`/logistics/jobs/${jobId}/pickup`, { pickupProof })
    return data.data
  },

  async deliver(jobId: string, opts: { deliveryProof?: string; recipientName?: string } = {}) {
    const { data } = await api.post(`/logistics/jobs/${jobId}/deliver`, {
      deliveryProof: opts.deliveryProof || PLACEHOLDER_PROOF,
      recipientName: opts.recipientName,
    })
    return data.data
  },

  async fail(jobId: string, reason: string) {
    const { data } = await api.post(`/logistics/jobs/${jobId}/fail`, { reason })
    return data.data
  },

  async tracking(shipmentId: string) {
    const { data } = await api.get(`/logistics/shipments/${shipmentId}/tracking`)
    return data.data
  },
}
