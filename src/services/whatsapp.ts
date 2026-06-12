import api from './api'

export const whatsappService = {
  async overview() {
    const { data } = await api.get('/whatsapp/overview')
    return data.data
  },
  async updateSettings(payload: { whatsappNumber?: string; settings?: Record<string, boolean> }) {
    const { data } = await api.patch('/whatsapp/settings', payload)
    return data.data
  },
  async broadcast(phoneNumber: string, message: string) {
    const { data } = await api.post('/whatsapp/broadcast', { phoneNumber, message })
    return data.data
  },
}
