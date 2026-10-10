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

export interface WithdrawalPayload {
  amount: number
  currency: string
  method: string // BANK | MOMO
  bankDetails: {
    accountName?: string
    accountNumber?: string
    bankName?: string
    bankCode?: string
    [k: string]: any
  }
}

export const walletService = {
  async getMyWallets(): Promise<WalletData[]> {
    const { data } = await api.get('/wallets/me')
    return data.data ?? []
  },

  async getTransactions(walletId: string, params?: { page?: number; limit?: number }): Promise<WalletTxn[]> {
    const { data } = await api.get(`/wallets/${walletId}/transactions`, { params })
    // TransformInterceptor extracts paginated `items` array directly into data.data
    const result = data.data
    return Array.isArray(result) ? result : result?.items ?? []
  },

  async getWallet(type: string, currency: string) {
    const { data } = await api.get(`/wallets/me/${type}/${currency}`)
    return data.data
  },

  async initializeTopup(amount: number, currency: string): Promise<{ success: boolean; simulated?: boolean; paid?: boolean; authorizationUrl?: string; reference?: string; message?: string }> {
    const { data } = await api.post('/payments/wallet-topup/initialize', { amount, currency })
    return data.data ?? data
  },

  async initWithdrawal(payload: WithdrawalPayload) {
    const { data } = await api.post('/wallets/withdraw', payload)
    return data.data
  },

  async withdraw(payload: WithdrawalPayload) {
    const { data } = await api.post('/wallets/withdraw', payload)
    return data.data
  },

  async topup(payload: { amount: number; currency: string; reference: string }) {
    const { data } = await api.post('/wallets/topup', payload)
    return data.data
  },
}
