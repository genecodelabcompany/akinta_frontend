import api from './api'

export interface CreateStorePayload {
  name: string
  slug: string
  description?: string
  whatsappNumber?: string
  categoryId?: string
  logo?: string
  banner?: string
  primaryColor?: string
}

export const storesService = {
  async myStore() {
    const { data } = await api.get('/stores/me')
    return data.data
  },

  async create(payload: CreateStorePayload) {
    const { data } = await api.post('/stores', payload)
    return data.data
  },

  async update(storeId: string, payload: Partial<CreateStorePayload>) {
    const { data } = await api.patch(`/stores/${storeId}`, payload)
    return data.data
  },

  async list(params?: { page?: number; limit?: number; search?: string }) {
    const { data } = await api.get('/stores', { params })
    return data
  },

  async get(slugOrId: string) {
    const { data } = await api.get(`/stores/${slugOrId}`)
    return data.data
  },
}
