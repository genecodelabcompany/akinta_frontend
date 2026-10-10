<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { walletService } from '@/services/wallet'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import WithdrawalModal from '@/components/logistics/WithdrawalModal.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const withdrawOpen = ref(false)
const period = ref<'daily' | 'weekly' | 'monthly'>('weekly')

const wallets = ref<any[]>([])
const rawTxns = ref<any[]>([])
const sellerWallet = computed(() => wallets.value.find((w) => w.type === 'SELLER' && w.currency === 'GHS') || wallets.value.find((w) => w.type === 'SELLER'))
const balance = computed(() => Number(sellerWallet.value?.balance || 0))

const IN_TYPES = ['CREDIT', 'ESCROW_RELEASE', 'TOPUP', 'REFERRAL_REWARD', 'REFUND', 'COMMISSION']
const todayStr = new Date().toDateString()
const logisticsTxns = computed(() =>
  rawTxns.value.map((t) => ({
    id: t.id,
    order: t.reference?.slice(-8) || t.id.slice(-8),
    status: IN_TYPES.includes(t.type) ? 'completed' : 'pending',
    earnings: IN_TYPES.includes(t.type) ? Number(t.amount) : 0,
    bonus: 0,
    fee: IN_TYPES.includes(t.type) ? 0 : -Number(t.amount),
    date: new Date(t.createdAt).toLocaleDateString(),
    today: new Date(t.createdAt).toDateString() === todayStr,
  })),
)

const todayEarnings = computed(() => logisticsTxns.value.filter((t) => t.today).reduce((s, t) => s + t.earnings, 0))
const totalEarnings = computed(() => logisticsTxns.value.reduce((s, t) => s + t.earnings, 0))
const totalBonuses = computed(() => 0)
const totalFees = computed(() => logisticsTxns.value.reduce((s, t) => s + Math.abs(t.fee), 0))
const totalNet = computed(() => balance.value)
const completedJobs = computed(() => logisticsTxns.value.filter((t) => t.status === 'completed').length)
const pendingEarnings = computed(() => 0)

const kpis = computed(() => {
  const f = fmt.value
  return [
    { icon: 'dollar', tint: 'green', label: "Today's Earnings", value: f(todayEarnings.value, { decimals: 0 }), delta: '', up: true },
    { icon: 'check', tint: 'blue', label: 'Completed Jobs', value: String(completedJobs.value), delta: '', up: true },
    { icon: 'wallet', tint: 'violet', label: 'Available Balance', value: f(balance.value, { decimals: 0 }), delta: '', up: true },
    { icon: 'chart', tint: 'gold', label: 'Total Earned', value: f(totalEarnings.value, { decimals: 0 }), delta: '', up: true },
  ]
})

async function load() {
  wallets.value = (await walletService.getMyWallets().catch(() => [])) || []
  if (sellerWallet.value?.id) {
    const res = await walletService.getTransactions(sellerWallet.value.id, { limit: 50 }).catch(() => [])
    rawTxns.value = Array.isArray(res) ? res : (res as any)?.items || []
  }
}
onMounted(load)
function onWithdrawDone() { withdrawOpen.value = false; load() }
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="ev-header">
      <div>
        <h2 class="ev-title">Wallet & Earnings</h2>
        <p class="ev-sub">Your income, bonuses and payout history</p>
      </div>
      <div class="center gap12">
        <div class="seg">
          <button :class="period === 'daily'   ? 'on' : ''" @click="period = 'daily'">Daily</button>
          <button :class="period === 'weekly'  ? 'on' : ''" @click="period = 'weekly'">Weekly</button>
          <button :class="period === 'monthly' ? 'on' : ''" @click="period = 'monthly'">Monthly</button>
        </div>
        <button class="btn btn-primary" @click="withdrawOpen = true">
          <AppIcon name="send" :size="15" /> Withdraw
        </button>
      </div>
    </div>

    <!-- Balance hero card -->
    <div class="ev-balance-card">
      <div class="ev-bc-bg" />
      <div class="ev-bc-inner">
        <div class="ev-bc-grid">

          <!-- Main balance -->
          <div class="ev-bc-main">
            <div class="ev-bc-lbl">Total Earnings (This Week)</div>
            <div class="ev-bc-amount">{{ fmt(totalEarnings, { decimals: 0 }) }}</div>
            <div class="ev-bc-sub-row">
              <div class="ev-bc-sub">
                <div class="ev-bc-sub-lbl">Base</div>
                <div class="ev-bc-sub-val">{{ fmt(totalEarnings * 0.82, { decimals: 0 }) }}</div>
              </div>
              <div class="ev-bc-divider" />
              <div class="ev-bc-sub">
                <div class="ev-bc-sub-lbl">Bonuses</div>
                <div class="ev-bc-sub-val" style="color:#4ade80">+{{ fmt(totalBonuses, { decimals: 0 }) }}</div>
              </div>
              <div class="ev-bc-divider" />
              <div class="ev-bc-sub">
                <div class="ev-bc-sub-lbl">Platform fees</div>
                <div class="ev-bc-sub-val" style="color:#f87171">−{{ fmt(totalFees, { decimals: 0 }) }}</div>
              </div>
              <div class="ev-bc-divider" />
              <div class="ev-bc-sub">
                <div class="ev-bc-sub-lbl">Net pay</div>
                <div class="ev-bc-sub-val" style="color:#4ade80;font-size:18px;font-weight:900">{{ fmt(totalNet, { decimals: 0 }) }}</div>
              </div>
            </div>

            <div class="ev-bc-actions">
              <button class="ev-bc-btn" @click="withdrawOpen = true">
                <AppIcon name="send" :size="16" /> Withdraw earnings
              </button>
              <button class="ev-bc-btn-ghost">
                <AppIcon name="download" :size="15" /> Statement
              </button>
            </div>
          </div>

          <!-- Right: Today quick stats -->
          <div class="ev-bc-right">
            <div class="ev-quick-stat ev-qs-today">
              <div class="ev-qs-label">Today</div>
              <div class="ev-qs-value">{{ fmt(todayEarnings, { decimals: 0 }) }}</div>
              <div class="ev-qs-meta">{{ logisticsTxns.filter(t => t.today).length }} deliveries</div>
            </div>
            <div class="ev-quick-stat ev-qs-pending">
              <div class="ev-qs-label">Pending</div>
              <div class="ev-qs-value">{{ fmt(pendingEarnings, { decimals: 0 }) }}</div>
              <div class="ev-qs-meta">Processing soon</div>
            </div>
            <div class="ev-quick-stat ev-qs-bonus">
              <div class="ev-qs-label">Bonus</div>
              <div class="ev-qs-value">{{ fmt(totalBonuses, { decimals: 0 }) }}</div>
              <div class="ev-qs-meta">Performance pay</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="ev-kpi-row">
      <div v-for="k in kpis" :key="k.label" class="ev-kpi-card">
        <div class="ev-kpi-top">
          <div class="ev-kpi-icon" :style="{ background: k.tint === 'green' ? '#dcfce7' : k.tint === 'blue' ? '#dbeafe' : k.tint === 'gold' ? '#fef9c3' : '#f5f3ff', color: k.tint === 'green' ? '#15803d' : k.tint === 'blue' ? '#1d4ed8' : k.tint === 'gold' ? '#92400e' : '#6d28d9' }">
            <AppIcon :name="k.icon" :size="17" />
          </div>
          <span class="ev-kpi-delta" :style="{ color: k.up ? '#15803d' : 'var(--danger)', background: k.up ? '#dcfce7' : 'var(--danger-soft)' }">
            <AppIcon :name="k.up ? 'arrowUp' : 'arrowDown'" :size="10" />
            {{ k.delta }}
          </span>
        </div>
        <div class="ev-kpi-value">{{ k.value }}</div>
        <div class="ev-kpi-label">{{ k.label }}</div>
      </div>
    </div>

    <!-- Transaction table -->
    <div class="card">
      <div class="ev-table-head">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Earnings History</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">Completed deliveries and payout records</p>
        </div>
        <div class="center gap8">
          <div class="search" style="min-width:200px">
            <AppIcon name="search" :size="16" />
            <input placeholder="Search orders…" />
          </div>
          <button class="btn btn-ghost btn-sm"><AppIcon name="download" :size="14" /> Export</button>
        </div>
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th>Order</th>
            <th>Status</th>
            <th class="right">Earnings</th>
            <th class="right">Bonus</th>
            <th class="right">Fee</th>
            <th class="right">Net</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in logisticsTxns" :key="t.id">
            <td>
              <span class="ev-order-ref">#{{ t.order }}</span>
            </td>
            <td><AppBadge :status="t.status" /></td>
            <td class="right" style="font-weight:700;color:#15803d">+{{ fmt(t.earnings) }}</td>
            <td class="right">
              <span v-if="t.bonus" style="color:#F59E0B;font-weight:700">+{{ fmt(t.bonus) }}</span>
              <span v-else class="cell-mut">—</span>
            </td>
            <td class="right" style="color:var(--danger)">{{ fmt(t.fee) }}</td>
            <td class="right">
              <span style="font-family:var(--font-head);font-size:14px;font-weight:800">
                {{ fmt(t.earnings + t.bonus + t.fee) }}
              </span>
            </td>
            <td class="cell-mut">{{ t.date }}</td>
          </tr>
        </tbody>
      </table>

      <div class="ev-table-footer">
        <span class="cell-mut">{{ logisticsTxns.length }} transactions · Net total: <strong style="color:var(--ink)">{{ fmt(totalNet, {decimals:0}) }}</strong></span>
      </div>
    </div>

    <WithdrawalModal :open="withdrawOpen" :balance="balance" @close="withdrawOpen = false" @done="onWithdrawDone" />
  </div>
</template>

<style scoped>
.ev-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: var(--gap); flex-wrap: wrap; }
.ev-title  { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
.ev-sub    { font-size: 13.5px; color: var(--muted); margin: 0; }

/* Balance card */
.ev-balance-card {
  position: relative; overflow: hidden; border-radius: var(--r-xl); margin-bottom: var(--gap);
  background: linear-gradient(140deg, #071c0e 0%, #0a3d1a 30%, #0f5c2d 65%, #16A34A 100%);
}
.ev-bc-bg {
  position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse at 85% 15%, rgba(74,222,128,.18), transparent 55%),
              radial-gradient(ellipse at 15% 85%, rgba(255,255,255,.04), transparent 50%);
}
.ev-bc-inner { position: relative; z-index: 1; padding: 28px 32px; }

.ev-bc-grid   { display: grid; grid-template-columns: 1.4fr 1fr; gap: 32px; align-items: start; }
.ev-bc-lbl    { font-size: 11.5px; color: rgba(255,255,255,.5); text-transform: uppercase; letter-spacing: .08em; font-weight: 600; margin-bottom: 8px; }
.ev-bc-amount { font-family: var(--font-head); font-size: 44px; font-weight: 900; color: #fff; letter-spacing: -.03em; margin-bottom: 18px; line-height: 1; }

.ev-bc-sub-row { display: flex; align-items: center; gap: 0; margin-bottom: 22px; flex-wrap: wrap; }
.ev-bc-sub { flex: 1; min-width: 80px; }
.ev-bc-sub-lbl { font-size: 11px; color: rgba(255,255,255,.45); margin-bottom: 4px; font-weight: 500; }
.ev-bc-sub-val { font-size: 15px; font-weight: 700; color: rgba(255,255,255,.9); }
.ev-bc-divider { width: 1px; height: 36px; background: rgba(255,255,255,.12); margin: 0 14px; flex: 0 0 1px; }

.ev-bc-actions { display: flex; gap: 10px; }
.ev-bc-btn {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
  background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.2);
  color: #fff; font-weight: 700; font-size: 14px; padding: 11px;
  border-radius: var(--r-sm); cursor: pointer; transition: all var(--t-fast);
}
.ev-bc-btn:hover { background: rgba(255,255,255,.22); }
.ev-bc-btn-ghost {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12);
  color: rgba(255,255,255,.7); font-size: 13.5px; font-weight: 600; padding: 11px 16px;
  border-radius: var(--r-sm); cursor: pointer; transition: all var(--t-fast);
}
.ev-bc-btn-ghost:hover { background: rgba(255,255,255,.12); }

/* Quick stats right panel */
.ev-bc-right { display: flex; flex-direction: column; gap: 10px; }
.ev-quick-stat { border-radius: var(--r); padding: 14px 16px; }
.ev-qs-today   { background: rgba(74,222,128,.12); border: 1px solid rgba(74,222,128,.2); }
.ev-qs-pending { background: rgba(245,158,11,.1);  border: 1px solid rgba(245,158,11,.2); }
.ev-qs-bonus   { background: rgba(139,92,246,.1);  border: 1px solid rgba(139,92,246,.2); }
.ev-qs-label   { font-size: 11px; color: rgba(255,255,255,.5); text-transform: uppercase; letter-spacing: .07em; font-weight: 700; margin-bottom: 4px; }
.ev-qs-value   { font-family: var(--font-head); font-size: 22px; font-weight: 800; color: #fff; letter-spacing: -.02em; }
.ev-qs-meta    { font-size: 11.5px; color: rgba(255,255,255,.45); margin-top: 2px; }

/* KPI row */
.ev-kpi-row  { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: var(--gap); }
.ev-kpi-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 18px 20px; box-shadow: var(--shadow-sm); transition: all var(--t-base); }
.ev-kpi-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.ev-kpi-top  { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.ev-kpi-icon { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; }
.ev-kpi-delta { display: inline-flex; align-items: center; gap: 3px; font-size: 11px; font-weight: 700; padding: 3px 7px; border-radius: 20px; }
.ev-kpi-value { font-family: var(--font-head); font-size: 22px; font-weight: 900; color: var(--ink); letter-spacing: -.02em; margin-bottom: 3px; }
.ev-kpi-label { font-size: 12.5px; color: var(--muted); font-weight: 500; }

/* Table */
.ev-table-head { display: flex; align-items: flex-start; justify-content: space-between; padding: var(--pad) var(--pad) 16px; gap: 16px; flex-wrap: wrap; }
.ev-order-ref  { font-family: ui-monospace,'SF Mono',Menlo,monospace; font-size: 12px; background: var(--surface-3); color: var(--muted); padding: 3px 7px; border-radius: 6px; font-weight: 700; }
.ev-table-footer { display: flex; align-items: center; padding: 14px var(--pad); border-top: 1px solid var(--border-3); }

@media (max-width: 900px) {
  .ev-bc-grid { grid-template-columns: 1fr; }
  .ev-kpi-row { grid-template-columns: 1fr 1fr; }
  .ev-bc-inner { padding: 20px; }
}
</style>
