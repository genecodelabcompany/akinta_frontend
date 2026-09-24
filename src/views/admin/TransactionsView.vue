<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type AdminTransaction } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const searchQ    = ref('')
const activeType = ref('All')

const txns = ref<AdminTransaction[]>([])

/** Real wallet-transaction enum values (see backend WalletTxnType). */
const typeColor: Record<string, [string, string]> = {
  CREDIT:          ['#dcfce7', '#15803d'],
  DEBIT:           ['#fef2f2', '#b91c1c'],
  TOPUP:           ['#dcfce7', '#15803d'],
  HOLD:            ['#f5f3ff', '#6d28d9'],
  RELEASE:         ['#eff6ff', '#1d4ed8'],
  ESCROW_HOLD:     ['#f5f3ff', '#6d28d9'],
  ESCROW_RELEASE:  ['#eff6ff', '#1d4ed8'],
  WITHDRAWAL:      ['#fef9c3', '#92400e'],
  REFUND:          ['#fef2f2', '#b91c1c'],
  COMMISSION:      ['#fef9c3', '#92400e'],
  REFERRAL_REWARD: ['#f5f3ff', '#6d28d9'],
  REVERSAL:        ['#fef2f2', '#b91c1c'],
  ADJUSTMENT:      ['#f1f5f9', '#475569'],
  // Legacy mock labels kept so nothing renders unstyled.
  Sale:            ['#dcfce7', '#15803d'],
  Payout:          ['#eff6ff', '#1d4ed8'],
  Refund:          ['#fef2f2', '#b91c1c'],
  Subscription:    ['#f5f3ff', '#6d28d9'],
  'Sourcing fee':  ['#fef9c3', '#92400e'],
}

/**
 * Defensive numeric coercion.
 *
 * Money can arrive as a JSON string (`"5.75"` from a Decimal column) and, when
 * summed with `+`, that concatenates instead of adding (`0 + "5.75"` →
 * `"05.7594.25"`) which then formats as `NaN`. Coerce once at the boundary.
 */
function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const n = Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** Filter tabs derived from the transaction types actually present. */
const types = computed(() => ['All', ...Array.from(new Set(txns.value.map(t => t.type))).sort()])

/** "ESCROW_RELEASE" → "Escrow Release" for display. */
function typeLabel(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

const filtered = computed(() => {
  let list = txns.value
  if (activeType.value !== 'All') list = list.filter(t => t.type === activeType.value)
  if (searchQ.value) list = list.filter(t =>
    t.id.toLowerCase().includes(searchQ.value.toLowerCase()) ||
    (t.wallet?.userId || '').toLowerCase().includes(searchQ.value.toLowerCase()) ||
    t.type.toLowerCase().includes(searchQ.value.toLowerCase())
  )
  return list
})

const refundCount = computed(() => filtered.value.filter(t => t.type.includes('REFUND')).length)

function shortDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

const totalVolume = computed(() =>
  filtered.value.reduce((sum, t) => sum + toNumber(t.amount), 0),
)

const avgAmount = computed(() =>
  filtered.value.length ? totalVolume.value / filtered.value.length : 0,
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const rows = await adminService.getTransactions()
    // Normalise money to numbers so every downstream calculation is safe.
    txns.value = rows.map(t => ({
      ...t,
      amount: toNumber(t.amount),
      balanceBefore: toNumber((t as any).balanceBefore),
      balanceAfter: toNumber((t as any).balanceAfter),
    }))
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message || e?.message || 'Failed to load transactions'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading transactions…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load transactions</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <!-- Header -->
      <div class="tv-header">
        <div>
          <h2 class="tv-title">Transaction Ledger</h2>
          <p class="tv-sub">All money movement across the KINTA platform</p>
        </div>
        <div class="center gap8">
          <button class="btn btn-ghost btn-sm" @click="load"><AppIcon name="refresh" :size="15" /> Refresh</button>
        </div>
      </div>

      <!-- KPIs (scoped to the active filter) -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="dollar"  tint="green"  label="Total volume"  :value="fmt(totalVolume, {decimals:0})" delta="filtered ledger" :up="true" />
        <StatCard icon="receipt" tint="blue"   label="Transactions"  :value="String(filtered.length)"         delta="entries in view"  :up="true" />
        <StatCard icon="wallet"  tint="violet" label="Avg. amount"   :value="filtered.length ? fmt(Math.round(avgAmount), {decimals:0}) : '—'" delta="per entry" :up="true" />
        <StatCard icon="x"       tint="rose"   label="Refunds"       :value="String(refundCount)"           delta="of filtered" :up="false" />
      </div>

      <!-- Table card -->
      <div class="card">
        <!-- Table toolbar -->
        <div class="tv-toolbar">
          <div class="tv-type-tabs">
            <button
              v-for="t in types"
              :key="t"
              :class="['tv-type-btn', activeType === t ? 'on' : '']"
              @click="activeType = t"
            >{{ t }}</button>
          </div>
          <div class="center gap10">
            <div class="search" style="min-width:220px">
              <AppIcon name="search" :size="16" />
              <input v-model="searchQ" placeholder="Search ID, party, type…" />
            </div>
            <div class="tv-summary">
              <span class="cell-mut">{{ filtered.length }} txns</span>
              <span class="tv-sep" />
              <span style="font-weight:700;font-size:13px;color:var(--ink)">{{ fmt(totalVolume, {decimals:0}) }}</span>
              <span class="cell-mut">vol</span>
            </div>
          </div>
        </div>

        <table class="tbl">
          <thead>
            <tr>
              <th>Transaction ID</th>
              <th>Type</th>
              <th>Wallet</th>
              <th>Date</th>
              <th class="right">Amount</th>
              <th class="right">Balance after</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in filtered" :key="t.id">
              <td>
                <span class="tv-id-pill">{{ t.id.slice(-10) }}</span>
                <div v-if="t.reference" class="cell-mut" style="margin-top:3px">
                  ref {{ t.reference.slice(-10) }}
                </div>
              </td>
              <td>
                <span
                  class="badge no-dot"
                  :style="{ background: typeColor[t.type]?.[0] ?? 'var(--surface-3)', color: typeColor[t.type]?.[1] ?? 'var(--muted)' }"
                >{{ typeLabel(t.type) }}</span>
              </td>
              <td>
                <div class="cell-mut" style="font-size:13px">{{ t.wallet?.type || '—' }} · {{ t.wallet?.currency || '—' }}</div>
              </td>
              <td class="muted">{{ shortDate(t.createdAt) }}</td>
              <td class="right">
                <span class="tv-amount">{{ fmt(t.amount) }}</span>
              </td>
              <td class="right muted">
                {{ t.balanceAfter != null ? fmt(t.balanceAfter) : '—' }}
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="filtered.length === 0" class="empty">
          <div class="empty-icon"><AppIcon name="receipt" :size="26" /></div>
          <h4>No transactions found</h4>
          <p>Try adjusting your filters or search query.</p>
        </div>

        <div class="tv-table-footer">
          <span class="cell-mut">Showing {{ filtered.length }} of {{ txns.length }} transactions</span>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tv-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: var(--gap); flex-wrap: wrap; }
.tv-title { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
.tv-sub { font-size: 13.5px; color: var(--muted); margin: 0; }
.tv-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 16px var(--pad); gap: 16px; flex-wrap: wrap; border-bottom: 1px solid var(--border-3); }
.tv-type-tabs { display: flex; padding: 3px; background: var(--surface-3); border: 1px solid var(--border); border-radius: 10px; gap: 2px; }
.tv-type-btn { padding: 6px 13px; border-radius: 8px; border: none; background: none; font-weight: 600; font-size: 13px; color: var(--muted); cursor: pointer; transition: all var(--t-fast); white-space: nowrap; }
.tv-type-btn.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-xs); }
.tv-summary { display: flex; align-items: center; gap: 8px; font-size: 12.5px; }
.tv-sep { width: 1px; height: 14px; background: var(--border); }
.gap10 { gap: 10px; }
.tv-id-pill { font-family: ui-monospace,'SF Mono',Menlo,monospace; font-size: 12px; background: var(--surface-3); color: var(--muted); padding: 3px 8px; border-radius: 6px; font-weight: 700; }
.tv-amount { font-family: var(--font-head); font-size: 14px; font-weight: 800; color: var(--ink); }
.tv-table-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px var(--pad); border-top: 1px solid var(--border-3); }
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
