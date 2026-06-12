<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenBuyerAddMoneyKey } from '@/composables/buyerKeys'
import { walletService } from '@/services/wallet'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const openAddMoney = inject(OpenBuyerAddMoneyKey)!

const activeTab = ref('All')
const tabs = ['All', 'Credits', 'Debits']
const wallets = ref<any[]>([])
const txns = ref<any[]>([])

const customerWallet = computed(() => wallets.value.find((w) => w.type === 'CUSTOMER' && w.currency === 'GHS') || wallets.value.find((w) => w.type === 'CUSTOMER'))
const referralWallet = computed(() => wallets.value.find((w) => w.type === 'REFERRAL' && w.currency === 'GHS'))
const escrowWallet = computed(() => wallets.value.find((w) => w.type === 'ESCROW' && w.currency === 'GHS'))
const balance = computed(() => Number(customerWallet.value?.balance || 0))
const referral = computed(() => Number(referralWallet.value?.balance || 0))
const escrow = computed(() => Number(escrowWallet.value?.balance || 0))

const IN_TYPES = ['CREDIT', 'TOPUP', 'ESCROW_RELEASE', 'REFERRAL_REWARD', 'REFUND', 'COMMISSION']
function humanize(t: string) { return t.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) }
const mappedTxns = computed(() =>
  txns.value.map((t) => ({
    k: humanize(t.type),
    r: t.reference?.slice(-10) || '—',
    d: new Date(t.createdAt).toLocaleDateString(),
    a: Number(t.amount),
    dir: IN_TYPES.includes(t.type) ? 'in' : 'out',
  })),
)
const filtered = computed(() => {
  if (activeTab.value === 'Credits') return mappedTxns.value.filter((t) => t.dir === 'in')
  if (activeTab.value === 'Debits') return mappedTxns.value.filter((t) => t.dir === 'out')
  return mappedTxns.value
})

const kpis = computed(() => [
  { icon: 'wallet', tint: 'teal', label: 'Wallet Balance', value: fmt.value(balance.value), delta: 'available' },
  { icon: 'shield', tint: 'green', label: 'In Escrow', value: fmt.value(escrow.value), delta: 'held' },
  { icon: 'users', tint: 'blue', label: 'Referral Rewards', value: fmt.value(referral.value), delta: 'earned' },
  { icon: 'gift', tint: 'violet', label: 'Total', value: fmt.value(balance.value + referral.value), delta: 'spendable' },
])

const quickActions = [
  { icon: 'plus', label: 'Add Money', action: () => openAddMoney() },
  { icon: 'download', label: 'Refresh', action: () => load() },
]

async function load() {
  try {
    wallets.value = (await walletService.getMyWallets()) || []
    if (customerWallet.value?.id) {
      const res = await walletService.getTransactions(customerWallet.value.id, { limit: 50 })
      txns.value = Array.isArray(res) ? res : (res as any)?.items || []
    }
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Balance Card -->
    <div class="bw-card">
      <div class="bw-card-bg" aria-hidden="true">
        <div class="bw-orb bw-orb1" />
        <div class="bw-orb bw-orb2" />
      </div>
      <div class="bw-card-inner">
        <div class="bw-card-top">
          <div>
            <div class="bw-lbl">KINTA Pay Balance</div>
            <div class="bw-amount">{{ fmt(balance) }}</div>
            <div class="bw-sub-amounts">
              <span class="bw-sub-item">
                <span class="bw-sub-lbl">Referral</span>
                <span class="bw-sub-val">{{ fmt(referral) }}</span>
              </span>
              <span class="bw-sub-sep" />
              <span class="bw-sub-item">
                <span class="bw-sub-lbl">In escrow</span>
                <span class="bw-sub-val">{{ fmt(escrow) }}</span>
              </span>
            </div>
          </div>
          <div class="bw-card-badge">
            <AppIcon name="shield" :size="14" />
            Escrow protected
          </div>
        </div>
        <div class="bw-actions">
          <button
            v-for="a in quickActions"
            :key="a.label"
            class="bw-action-btn"
            @click="a.action()"
          >
            <div class="bw-action-ico"><AppIcon :name="a.icon" :size="18" /></div>
            <span>{{ a.label }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- KPI row -->
    <div class="bw-kpi-row">
      <div v-for="k in kpis" :key="k.label" class="bw-kpi">
        <div class="bw-kpi-head">
          <AppTile :icon="k.icon" :tint="k.tint" :size="36" :radius="10" />
          <span class="bw-kpi-delta" :style="{ color: '#15803d', background: '#dcfce7' }">{{ k.delta }}</span>
        </div>
        <div class="bw-kpi-val">{{ k.value }}</div>
        <div class="bw-kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <!-- Transactions -->
    <div class="card">
      <div class="bw-txn-header">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Transactions</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">Your wallet activity</p>
        </div>
        <div class="center gap8">
          <div class="bw-tabs">
            <button
              v-for="t in tabs"
              :key="t"
              :class="['bw-tab', activeTab === t ? 'on' : '']"
              @click="activeTab = t"
            >{{ t }}</button>
          </div>
        </div>
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Reference</th>
            <th>Date</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(t, i) in filtered" :key="i">
            <td>
              <div class="prod-cell">
                <div
                  class="bw-txn-ico"
                  :style="{ background: t.dir === 'in' ? '#dcfce7' : '#fef2f2', color: t.dir === 'in' ? '#15803d' : 'var(--danger)' }"
                >
                  <AppIcon :name="t.dir === 'in' ? 'arrowDown' : 'arrowUp'" :size="16" />
                </div>
                <div>
                  <div class="cell-strong">{{ t.k }}</div>
                  <div class="cell-mut" style="margin-top:1px">{{ t.dir === 'in' ? 'Credit' : 'Debit' }}</div>
                </div>
              </div>
            </td>
            <td>
              <span class="bw-ref">{{ t.r }}</span>
            </td>
            <td class="cell-mut">{{ t.d }}</td>
            <td class="right">
              <span
                style="font-family:var(--font-head);font-size:14px;font-weight:800"
                :style="{ color: t.dir === 'in' ? '#15803d' : 'var(--ink)' }"
              >{{ t.dir === 'in' ? '+' : '−' }}{{ fmt(t.a) }}</span>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="filtered.length === 0" class="empty">
        <div class="empty-icon"><AppIcon name="receipt" :size="26" /></div>
        <h4>No transactions</h4>
        <p>No {{ activeTab.toLowerCase() }} yet.</p>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* Balance card */
.bw-card {
  position: relative; overflow: hidden; border-radius: var(--r-xl);
  background: linear-gradient(140deg, #0a1628 0%, #0f2d4f 40%, #0a3d1a 75%, #16A34A 100%);
  margin-bottom: var(--gap);
}
.bw-card-bg { position: absolute; inset: 0; pointer-events: none; }
.bw-orb { position: absolute; border-radius: 50%; }
.bw-orb1 { width: 300px; height: 300px; top: -80px; right: -60px; background: radial-gradient(circle,rgba(74,222,128,.2),transparent 70%); }
.bw-orb2 { width: 200px; height: 200px; bottom: -60px; left: 20%; background: radial-gradient(circle,rgba(59,130,246,.12),transparent 70%); }
.bw-card-inner { position: relative; z-index: 1; padding: 28px 32px; }
.bw-card-top { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; }
.bw-lbl { font-size: 12px; color: rgba(255,255,255,.5); font-weight: 600; text-transform: uppercase; letter-spacing: .08em; margin-bottom: 8px; }
.bw-amount { font-family: var(--font-head); font-size: 44px; font-weight: 900; color: #fff; letter-spacing: -.03em; line-height: 1; margin-bottom: 16px; }
.bw-sub-amounts { display: flex; align-items: center; gap: 0; }
.bw-sub-item { display: flex; flex-direction: column; gap: 2px; }
.bw-sub-lbl { font-size: 11px; color: rgba(255,255,255,.45); font-weight: 500; }
.bw-sub-val { font-size: 14px; font-weight: 700; color: rgba(255,255,255,.85); }
.bw-sub-sep { width: 1px; height: 32px; background: rgba(255,255,255,.12); margin: 0 18px; }
.bw-card-badge {
  display: inline-flex; align-items: center; gap: 6px;
  background: rgba(74,222,128,.14); border: 1px solid rgba(74,222,128,.25);
  color: #4ade80; font-size: 12px; font-weight: 600; padding: 6px 14px; border-radius: 30px;
}
.bw-actions { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }
.bw-action-btn {
  display: flex; flex-direction: column; align-items: center; gap: 7px;
  background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.1);
  border-radius: var(--r); padding: 14px 8px; cursor: pointer;
  color: rgba(255,255,255,.85); font-size: 12px; font-weight: 600;
  transition: all var(--t-fast);
}
.bw-action-btn:hover { background: rgba(255,255,255,.15); }
.bw-action-ico { width: 38px; height: 38px; border-radius: 11px; background: rgba(255,255,255,.12); display: grid; place-items: center; }

/* KPI row */
.bw-kpi-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; margin-bottom: var(--gap); }
.bw-kpi { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 18px 20px; box-shadow: var(--shadow-sm); transition: all var(--t-base); }
.bw-kpi:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.bw-kpi-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.bw-kpi-delta { font-size: 11.5px; font-weight: 700; padding: 3px 8px; border-radius: 20px; }
.bw-kpi-val { font-family: var(--font-head); font-size: 22px; font-weight: 800; color: var(--ink); letter-spacing: -.02em; margin-bottom: 3px; }
.bw-kpi-lbl { font-size: 12.5px; color: var(--muted); }

/* Txn header */
.bw-txn-header { display: flex; align-items: flex-start; justify-content: space-between; padding: var(--pad) var(--pad) 16px; gap: 16px; flex-wrap: wrap; }
.bw-tabs { display: flex; padding: 3px; background: var(--surface-3); border: 1px solid var(--border); border-radius: 10px; gap: 2px; }
.bw-tab { padding: 6px 13px; border-radius: 8px; border: none; background: none; font-weight: 600; font-size: 13px; color: var(--muted); cursor: pointer; transition: all var(--t-fast); }
.bw-tab.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-xs); }
.bw-txn-ico { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; flex: 0 0 38px; }
.bw-ref { font-family: ui-monospace,'SF Mono',Menlo,monospace; font-size: 12px; background: var(--surface-3); color: var(--muted); padding: 3px 8px; border-radius: 6px; }

@media (max-width: 760px) {
  .bw-kpi-row { grid-template-columns: 1fr 1fr; }
  .bw-amount { font-size: 34px; }
  .bw-card-inner { padding: 20px; }
}
</style>
