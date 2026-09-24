import { ref } from 'vue'

export type LocalWalletTxn = {
  id: string; type: 'DEBIT' | 'CREDIT'; amount: number
  description: string; createdAt: string; reference: string
  balanceBefore: number; balanceAfter: number
}

// Module-level singleton — shared across all buyer views
const balance    = ref(0)
const loaded     = ref(false)
const localTxns  = ref<LocalWalletTxn[]>([])

export function useWalletStore() {
  function setBalance(n: number) {
    balance.value = n
    loaded.value  = true
  }

  function deduct(amount: number, description = 'Wallet payment', reference = '') {
    const before  = balance.value
    balance.value = Math.max(0, balance.value - amount)
    loaded.value  = true
    localTxns.value.unshift({
      id: `local-${Date.now()}`,
      type: 'DEBIT',
      amount,
      description,
      createdAt:     new Date().toISOString(),
      reference:     reference || `LOCAL-${Date.now()}`,
      balanceBefore: before,
      balanceAfter:  balance.value,
    })
  }

  function credit(amount: number, description = 'Wallet credit', reference = '') {
    const before  = balance.value
    balance.value += amount
    localTxns.value.unshift({
      id: `local-${Date.now()}`,
      type: 'CREDIT',
      amount,
      description,
      createdAt:     new Date().toISOString(),
      reference:     reference || `LOCAL-${Date.now()}`,
      balanceBefore: before,
      balanceAfter:  balance.value,
    })
  }

  const canAfford = (amount: number) => balance.value >= amount

  return { balance, loaded, localTxns, setBalance, deduct, credit, canAfford }
}
