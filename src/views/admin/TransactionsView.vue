<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminTxns } from '@/data/admin'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const searchQ    = ref('')
const activeType = ref('All')
const types      = ['All', 'Sale', 'Payout', 'Refund', 'Subscription']

const typeTint: Record<string, string> = {
  Sale: 'green', Payout: 'blue', Refund: 'rose', Subscription: 'violet', 'Sourcing fee': 'gold',
}
const typeColor: Record<string, [string, string]> = {
  Sale:         ['#dcfce7', '#15803d'],
  Payout:       ['#eff6ff', '#1d4ed8'],
  Refund:       ['#fef2f2', '#b91c1c'],
  Subscription: ['#f5f3ff', '#6d28d9'],
  'Sourcing fee': ['#fef9c3', '#92400e'],
}

const filtered = computed(() => {
  let list = adminTxns
  if (activeType.value !== 'All') list = list.filter(t => t.type === activeType.value)
  if (searchQ.value) list = list.filter(t =>
    t.id.toLowerCase().includes(searchQ.value.toLowerCase()) ||
    t.party.toLowerCase().includes(searchQ.value.toLowerCase()) ||
    t.type.toLowerCase().includes(searchQ.value.toLowerCase())
  )
  return list
})

const totalVolume  = computed(() => filtered.value.reduce((s, t) => s + t.amount, 0))
const totalFees    = computed(() => filtered.value.reduce((s, t) => s + (t.fee || 0), 0))
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="tv-header">
      <div>
        <h2 class="tv-title">Transaction Ledger</h2>
        <p class="tv-sub">All money movement across the KINTA platform</p>
      </div>
      <div class="center gap8">
        <button class="btn btn-ghost btn-sm"><AppIcon name="filter" :size="15" /> Filter</button>
        <button class="btn btn-primary"><AppIcon name="download" :size="15" /> Export CSV</button>
      </div>
    </div>

    <!-- KPIs -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar"  tint="green"  label="GMV (7d)"           :value="fmt(389420, {decimals:0})" delta="19%" :up="true" />
      <StatCard icon="receipt" tint="blue"   label="Platform fees"      :value="fmt(35160, {decimals:0})"  delta="14%" :up="true" />
      <StatCard icon="wallet"  tint="violet" label="Payouts to sellers" :value="fmt(298400, {decimals:0})" delta="17%" :up="true" />
      <StatCard icon="x"       tint="rose"   label="Refunds issued"     :value="fmt(4180, {decimals:0})"   delta="3%"  :up="false" />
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
            <span class="tv-sep" />
            <span style="font-weight:700;font-size:13px;color:var(--accent)">{{ fmt(totalFees, {decimals:0}) }}</span>
            <span class="cell-mut">fees</span>
          </div>
        </div>
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th>Transaction ID</th>
            <th>Type</th>
            <th>Parties</th>
            <th>Method</th>
            <th>Status</th>
            <th class="right">Fee</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in filtered" :key="t.id">
            <td>
              <span class="tv-id-pill">{{ t.id }}</span>
            </td>
            <td>
              <span
                class="badge no-dot"
                :style="{ background: typeColor[t.type]?.[0] ?? 'var(--surface-3)', color: typeColor[t.type]?.[1] ?? 'var(--muted)' }"
              >{{ t.type }}</span>
            </td>
            <td>
              <div>
                <div class="cell-strong" style="font-size:13.5px">{{ t.party.split('→')[0]?.trim() }}</div>
                <div v-if="t.party.includes('→')" class="cell-mut" style="margin-top:1px">
                  → {{ t.party.split('→')[1]?.trim() }}
                </div>
              </div>
            </td>
            <td>
              <div class="tv-method">
                <div class="tv-method-dot" :style="{ background: t.method === 'MoMo' ? '#F59E0B' : t.method === 'Card' ? '#3B82F6' : '#64748B' }" />
                {{ t.method }}
              </div>
            </td>
            <td><AppBadge :status="t.status" /></td>
            <td class="right">
              <span v-if="t.fee" class="cell-mut" style="font-size:13px">{{ fmt(t.fee) }}</span>
              <span v-else class="cell-mut">—</span>
            </td>
            <td class="right">
              <span class="tv-amount">{{ fmt(t.amount) }}</span>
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
        <span class="cell-mut">Showing {{ filtered.length }} of {{ adminTxns.length }} transactions</span>
        <button class="btn btn-ghost btn-sm">Load more</button>
      </div>
    </div>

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

.tv-method { display: flex; align-items: center; gap: 7px; font-size: 13.5px; color: var(--ink-2); font-weight: 500; }
.tv-method-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 7px; }

.tv-amount { font-family: var(--font-head); font-size: 14px; font-weight: 800; color: var(--ink); }

.tv-table-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px var(--pad); border-top: 1px solid var(--border-3); }
</style>
