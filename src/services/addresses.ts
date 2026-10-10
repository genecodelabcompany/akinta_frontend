import api from './api'

export interface Address {
  id: string
  label?: string | null
  firstName: string
  lastName: string
  line1: string
  line2?: string | null
  city: string
  state?: string | null
  country: string
  postalCode?: string | null
  phone?: string | null
  isDefault: boolean
  createdAt: string
}

export type AddressPayload = Omit<Address, 'id' | 'createdAt'>

export const addressService = {
  async list(): Promise<Address[]> {
    const { data } = await api.get('/addresses/me')
    return data.data ?? []
  },

  async create(payload: AddressPayload): Promise<Address> {
    const { data } = await api.post('/addresses', payload)
    return data.data
  },

  async update(id: string, payload: AddressPayload): Promise<Address> {
    const { data } = await api.patch(`/addresses/${id}`, payload)
    return data.data
  },

  async setDefault(id: string): Promise<Address> {
    const { data } = await api.patch(`/addresses/${id}/default`)
    return data.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/addresses/${id}`)
  },

  async mine(): Promise<Address[]> {
    const { data } = await api.get('/addresses/me')
    return data.data ?? []
  },

}

export const addressesService = {
  mine: addressService.mine,
  create: addressService.create,
  update: addressService.update,
  setDefault: addressService.setDefault,
  remove: addressService.remove,
}
