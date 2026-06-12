import api from './api'

export interface CreateStorePayload {
  name: string
  slug: string
  description?: string
  logo?: string
  banner?: string
  primaryColor?: string
  whatsappNumber?: string
  categoryId?: string
}

export const storesService = {
  /** Seller: get own store (404 if none yet). */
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

  async updateBranding(storeId: string, payload: { logo?: string; banner?: string; primaryColor?: string }) {
    const { data } = await api.patch(`/stores/${storeId}/branding`, payload)
    return data.data
  },

  /** Public: browse active stores. */
  async list() {
    const { data } = await api.get('/stores')
    return data.data
  },

  /** Public: view a store by slug. */
  async getBySlug(slug: string) {
    const { data } = await api.get(`/stores/${slug}`)
    return data.data
  },

  async remove(storeId: string) {
    const { data } = await api.delete(`/stores/${storeId}`)
    return data.data
  },
}
