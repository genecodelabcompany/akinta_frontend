import api, { API_BASE_URL } from './api'
import axios from 'axios'

const pub = axios.create({ baseURL: API_BASE_URL, timeout: 12000 })

export interface ApiPlan {
  id: string
  name: string
  price: number
  transactionFee: number
  maxProducts: number
  limits: Record<string, number>
  features: string[]
  isActive: boolean
  sortOrder: number
}

export interface ApiSubscription {
  id?: string
  status: string
  plan: ApiPlan | null
  currentPeriodEnd?: string
  createdAt?: string
}

export const subscriptionService = {
  async getPlans(): Promise<ApiPlan[]> {
    const { data } = await pub.get('/subscriptions/plans')
    return data?.data ?? data ?? []
  },

  async getMySubscription(storeId: string): Promise<ApiSubscription> {
    const { data } = await api.get('/subscriptions/me', { params: { storeId } })
    return data?.data ?? data
  },

  async subscribe(planId: string, storeId: string, paymentMethod = 'wallet'): Promise<ApiSubscription> {
    const { data } = await api.post('/subscriptions', { planId, storeId, paymentMethod })
    return data?.data ?? data
  },

  async cancel(storeId: string) {
    const { data } = await api.delete('/subscriptions', { params: { storeId } })
    return data?.data ?? data
  },

}

export const subscriptionsService = {
  async plans() { return subscriptionService.getPlans() },
  async mySubscription(storeId: string) { return subscriptionService.getMySubscription(storeId) },
  async subscribe(storeId: string, planId: string, paymentMethod?: 'wallet' | 'paystack', couponCode?: string) {
    const { data } = await api.post('/subscriptions', { planId, paymentMethod, couponCode }, { params: { storeId } })
    return data.data
  },
  cancel: subscriptionService.cancel,
}
