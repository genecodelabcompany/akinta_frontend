import api from './api'

export interface CreateProductPayload {
  name: string
  description?: string
  shortDesc?: string
  basePrice: number
  comparePrice?: number
  currency?: string
  sku?: string
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED'
  categoryId?: string
  tags?: string[]
  images?: string[]
}

export interface ProductFilterParams {
  search?: string
  categoryId?: string
  status?: string
  minPrice?: number
  maxPrice?: number
  page?: number
  limit?: number
}

export const productsService = {
  async list(storeId: string, params?: ProductFilterParams) {
    const { data } = await api.get('/products', { params: { storeId, ...params } })
    return data
  },

  async get(id: string) {
    const { data } = await api.get(`/products/${id}`)
    return data.data
  },

  async create(storeId: string, payload: CreateProductPayload) {
    const { data } = await api.post('/products', payload, { params: { storeId } })
    return data.data
  },

  async update(productId: string, payload: Partial<CreateProductPayload>) {
    const { data } = await api.patch(`/products/${productId}`, payload)
    return data.data
  },

  async remove(productId: string) {
    const { data } = await api.delete(`/products/${productId}`)
    return data.data
  },

  async uploadImage(imageBase64: string, mimeType: string): Promise<string> {
    const { data } = await api.post('/uploads/image', { imageBase64, mimeType })
    return data.data?.url ?? ''
  },
}
