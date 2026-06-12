import api from './api'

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
  async getMyWallets() {
    const { data } = await api.get('/wallets/me')
    return data.data
  },

  async getWallet(type: string, currency: string) {
    const { data } = await api.get(`/wallets/me/${type}/${currency}`)
    return data.data
  },

  async getTransactions(walletId: string, params?: { page?: number; limit?: number }) {
    const { data } = await api.get(`/wallets/${walletId}/transactions`, { params })
    return data.data // { items, total, page, limit }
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
