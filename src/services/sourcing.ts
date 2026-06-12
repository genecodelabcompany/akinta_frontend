import api from './api'

export const sourcingService = {
  async myRequests() {
    const { data } = await api.get('/sourcing/me')
    return data.data
  },
  async create(payload: { imageUrl: string; description?: string }) {
    const { data } = await api.post('/sourcing', payload)
    return data.data
  },
  async get(id: string) {
    const { data } = await api.get(`/sourcing/${id}`)
    return data.data
  },
}
