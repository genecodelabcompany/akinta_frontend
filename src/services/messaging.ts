import api, { getAccessToken } from './api'

export interface ApiParticipant {
  userId: string
  role: string
  user: {
    id: string
    firstName: string
    lastName: string
    avatar: string | null
    activeRole: string
  }
}

export interface ApiConversation {
  id: string
  type: string
  title?: string
  orderId?: string
  lastMessageAt: string
  createdAt: string
  participants: ApiParticipant[]
  messages?: ApiMessage[]
  unreadCount?: number
  order?: {
    id: string
    orderNumber: string
    status: string
    items: Array<{
      id: string
      name: string
      qty: number
      price: number
      product: {
        id: string
        name: string
        images: Array<{ id: string; url: string; isPrimary: boolean }>
      }
    }>
  }
}

export interface ApiMessage {
  id: string
  conversationId: string
  senderId: string
  senderRole: string
  type: string
  content: string
  metadata?: string
  createdAt: string
  sender: {
    id: string
    firstName: string
    lastName: string
    avatar: string | null
  }
}

export interface ApiPaginated<T> {
  data: T[]
  meta: { page: number; limit: number; total: number; pages: number }
}

export const messagingService = {
  async getConversations(page = 1, limit = 20): Promise<ApiPaginated<ApiConversation>> {
    const { data } = await api.get('/messaging/conversations', { params: { page, limit } })
    // NestJS TransformInterceptor wraps: { success, data: <inner>, meta }
    const inner = data?.data ?? data
    return inner
  },

  async getConversation(id: string): Promise<ApiConversation> {
    const { data } = await api.get(`/messaging/conversations/${id}`)
    return data?.data ?? data
  },

  async createConversation(payload: {
    type?: string
    title?: string
    participantIds: string[]
    orderId?: string
  }): Promise<ApiConversation> {
    const { data } = await api.post('/messaging/conversations', payload)
    return data?.data ?? data
  },

  async getMessages(conversationId: string, page = 1, limit = 50): Promise<ApiPaginated<ApiMessage>> {
    const { data } = await api.get(`/messaging/conversations/${conversationId}/messages`, { params: { page, limit } })
    const inner = data?.data ?? data
    return inner
  },

  async sendMessage(conversationId: string, content: string): Promise<ApiMessage> {
    const { data } = await api.post(`/messaging/conversations/${conversationId}/messages`, { content, type: 'TEXT' })
    return data?.data ?? data
  },

  async deleteMessage(messageId: string): Promise<{ success: boolean }> {
    const { data } = await api.delete(`/messaging/messages/${messageId}`)
    return data?.data ?? data
  },

  getWebSocketUrl(): string {
    const base = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:3000'
    const url = new URL(base)
    return `${url.protocol}//${url.host}`
  },
}
