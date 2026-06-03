import api from './api'

export const walletService = {
  async getMyWallets() {
    const { data } = await api.get('/wallets/me')
    return data.data
  },

  async getTransactions(params?: { page?: number; limit?: number; type?: string }) {
    const { data } = await api.get('/wallets/transactions', { params })
    return data
  },

  async initWithdrawal(payload: { amount: number; method: string; accountDetails: object }) {
    const { data } = await api.post('/wallets/withdraw', payload)
    return data.data
  },
}
