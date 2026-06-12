import api from './api'

export interface Address {
  id: string
  label?: string
  firstName: string
  lastName: string
  line1: string
  line2?: string
  city: string
  state?: string
  country: string
  postalCode?: string
  phone?: string
  isDefault: boolean
}

export const addressesService = {
  async mine() {
    const { data } = await api.get('/addresses/me')
    return data.data as Address[]
  },
  async create(payload: Partial<Address>) {
    const { data } = await api.post('/addresses', payload)
    return data.data
  },
  async update(id: string, payload: Partial<Address>) {
    const { data } = await api.patch(`/addresses/${id}`, payload)
    return data.data
  },
  async setDefault(id: string) {
    const { data } = await api.patch(`/addresses/${id}/default`, {})
    return data.data
  },
  async remove(id: string) {
    const { data } = await api.delete(`/addresses/${id}`)
    return data.data
  },
}
