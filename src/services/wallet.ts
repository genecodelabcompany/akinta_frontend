import api from './api'

export interface WalletData {
  id: string
  type: string
  currency: string
  balance: number | string
  isActive: boolean
}

export interface WalletTxn {
  id: string
  type: string
  amount: number | string
  balanceBefore: number | string
  balanceAfter: number | string
  reference?: string | null
  description?: string | null
  createdAt: string
}

export const walletService = {
  async getMyWallets(): Promise<WalletData[]> {
    const { data } = await api.get('/wallets/me')
    return data.data ?? []
  },

  async getTransactions(walletId: string, params?: { page?: number; limit?: number }): Promise<WalletTxn[]> {
    const { data } = await api.get(`/wallets/${walletId}/transactions`, { params })
    // TransformInterceptor extracts paginated `items` array directly into data.data
    return Array.isArray(data.data) ? data.data : []
  },

  async initializeTopup(amount: number, currency: string): Promise<{ success: boolean; simulated?: boolean; paid?: boolean; authorizationUrl?: string; reference?: string; message?: string }> {
    const { data } = await api.post('/payments/wallet-topup/initialize', { amount, currency })
    return data.data ?? data
  },

  async initWithdrawal(payload: { amount: number; method: string; bankDetails: object }) {
    const { data } = await api.post('/wallets/withdraw', payload)
    return data.data
  },
}
