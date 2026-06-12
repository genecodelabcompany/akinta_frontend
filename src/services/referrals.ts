import api from './api'

export const referralsService = {
  /** Current user's referral code, stats and invited users. */
  async mySummary() {
    const { data } = await api.get('/referrals/me')
    return data.data
  },
}
