import api from './api'

export interface CreateProductPayload {
  name: string
  description?: string
  shortDesc?: string
  basePrice: number
  comparePrice?: number
  currency?: string
  sku?: string
  status?: 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'ARCHIVED'
  categoryId?: string
  tags?: string[]
  attributes?: Record<string, any>
  images?: string[]
  variants?: Array<{ name: string; sku?: string; price: number; stock?: number; attributes?: Record<string, any> }>
}

export interface ProductFilterParams {
  search?: string
  storeId?: string
  status?: string
  categoryId?: string
  minPrice?: number
  maxPrice?: number
  page?: number
  limit?: number
}

export const productsService = {
  /** Public catalog (ACTIVE only) or, with storeId, a seller's full catalog. */
  async list(params?: ProductFilterParams) {
    const { data } = await api.get('/products', { params })
    return data.data // { items, total, page, limit }
  },

  /** Seller: list all products for a store (any status). */
  async listForStore(storeId: string, params?: ProductFilterParams) {
    const { data } = await api.get('/products', { params: { storeId, ...params } })
    return data.data
  },

  async categories() {
    const { data } = await api.get('/products/categories')
    return data.data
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

  async addVariant(productId: string, payload: { name: string; sku?: string; price: number; stock?: number; attributes?: Record<string, any> }) {
    const { data } = await api.post(`/products/${productId}/variants`, payload)
    return data.data
  },

  async updateStock(productId: string, variantId: string, qty: number, type: 'STOCK_IN' | 'STOCK_OUT', note?: string) {
    const { data } = await api.post(`/products/${productId}/variants/${variantId}/stock`, null, {
      params: { qty, type, note },
    })
    return data.data
  },
}
