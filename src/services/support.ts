import api from './api'

export const supportService = {
  async myTickets() {
    const { data } = await api.get('/support/tickets/me')
    return data.data
  },
  async getTicket(id: string) {
    const { data } = await api.get(`/support/tickets/${id}`)
    return data.data
  },
  async createTicket(payload: { subject: string; category?: string; message: string }) {
    const { data } = await api.post('/support/tickets', payload)
    return data.data
  },
  async sendMessage(id: string, body: string) {
    const { data } = await api.post(`/support/tickets/${id}/messages`, { body })
    return data.data
  },
}
