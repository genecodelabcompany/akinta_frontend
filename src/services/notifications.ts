import api from './api'

export const notificationsService = {
  async list() {
    const { data } = await api.get('/notifications')
    return data.data
  },
  async unreadCount(): Promise<number> {
    const { data } = await api.get('/notifications/unread-count')
    return data.data?.count ?? 0
  },
  async markRead(id: string) {
    await api.patch(`/notifications/${id}/read`)
  },
  async markAllRead() {
    await api.patch('/notifications/read-all')
  },
}
