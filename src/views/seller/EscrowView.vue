<script setup lang="ts">
import { computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey } from '@/composables/useLayout'
import { escrowItems, orders } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'
import PageHead from '@/components/PageHead.vue'
import type { Order } from '@/types'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const openOrder = inject(OpenOrderKey)!

const held = escrowItems.filter(e => e.state === 'held')
const heldTotal = held.reduce((s, e) => s + e.amount, 0)

function viewOrder(id: string) {
  const o = orders.find(o => o.id === id)
  if (o) openOrder(o as Order)
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Escrow" sub="Buyer-protected funds held until delivery is confirmed">
      <DatePill />
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="shield" tint="violet" label="Escrow held"      :value="fmt(heldTotal)" :foot="`${held.length} orders protected`" delta="—" :up="true" />
      <StatCard icon="check"  tint="green"  label="Released (30d)"   :value="fmt(8940)"      delta="42 orders" :up="true" />
      <StatCard icon="clock"  tint="gold"   label="Avg. release time" value="1.8 days"        foot="after delivery" delta="—" :up="true" />
      <StatCard icon="x"      tint="rose"   label="Disputed"         :value="fmt(219)"       foot="1 open case" delta="5.6%" :up="false" />
    </div>

    <!-- Escrow info banner -->
    <div class="esc-info-banner">
      <AppIcon name="shield" :size="18" style="color:#1d4ed8;flex:0 0 18px" />
      <div>
        <strong>How KINTA Escrow works:</strong>
        When a buyer places an order, funds are held securely. Upon delivery confirmation (or 48h after delivery), funds are automatically released to your balance.
      </div>
    </div>

    <!-- Escrow items -->
    <div class="card">
      <div class="esc-table-head">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Funds in Escrow</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">{{ escrowItems.filter(e => e.state === 'held').length }} orders actively held</p>
        </div>
        <div class="search" style="min-width:200px">
          <AppIcon name="search" :size="16" />
          <input placeholder="Search orders…" />
        </div>
      </div>
      <table class="tbl">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Product</th>
            <th>Held for</th>
            <th>Status</th>
            <th class="right">Amount</th>
            <th class="right">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in escrowItems" :key="e.id">
            <td>
              <button
                class="esc-order-link"
                @click="viewOrder(e.id)"
              >#{{ e.id }}</button>
            </td>
            <td>
              <div class="cell-strong" style="font-size:13.5px">{{ e.customer }}</div>
            </td>
            <td class="cell-mut">{{ e.product }}</td>
            <td>
              <div class="esc-held-pill">
                <AppIcon name="clock" :size="13" />
                {{ e.held }}
              </div>
            </td>
            <td><AppBadge :status="e.state" /></td>
            <td class="right">
              <span style="font-family:var(--font-head);font-size:14px;font-weight:800;color:var(--ink)">{{ fmt(e.amount) }}</span>
            </td>
            <td class="right">
              <button v-if="e.state === 'disputed'" class="btn btn-ghost btn-sm">
                <AppIcon name="eye" :size="13" /> View case
              </button>
              <button v-else-if="e.state === 'released'" class="btn btn-xs" style="background:var(--green-soft);color:var(--green-700);border:none" disabled>
                Released
              </button>
              <button v-else class="btn btn-primary btn-sm">
                <AppIcon name="check" :size="13" /> Release
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="esc-table-foot">
        <span class="cell-mut">Total held: <strong style="color:var(--ink)">{{ fmt(heldTotal) }}</strong></span>
        <button class="btn btn-ghost btn-sm"><AppIcon name="download" :size="14" /> Export</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.esc-info-banner {
  display: flex; align-items: flex-start; gap: 12px; background: #eff6ff;
  border: 1px solid #bfdbfe; border-radius: var(--r); padding: 14px 18px;
  margin-bottom: var(--gap); font-size: 13.5px; color: #1e3a5f; line-height: 1.5;
}
.esc-table-head { display: flex; align-items: flex-start; justify-content: space-between; padding: var(--pad) var(--pad) 16px; gap: 16px; flex-wrap: wrap; }
.esc-order-link { background: none; border: none; color: var(--accent); font-weight: 700; font-size: 13.5px; font-family: ui-monospace,'SF Mono',monospace; cursor: pointer; padding: 3px 8px; border-radius: 6px; transition: background var(--t-fast); }
.esc-order-link:hover { background: var(--green-soft); }
.esc-held-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: var(--muted); background: var(--surface-3); padding: 3px 9px; border-radius: 20px; font-weight: 600; }
.esc-table-foot { display: flex; align-items: center; justify-content: space-between; padding: 14px var(--pad); border-top: 1px solid var(--border-3); }
</style>
