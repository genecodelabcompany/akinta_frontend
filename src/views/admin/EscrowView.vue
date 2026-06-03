<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import { adminSellers } from '@/data/admin'
import { escrowItems, orders } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'
import type { Order } from '@/types'

const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const openOrder = inject(OpenAdminOrderKey)!

const items = ref(escrowItems.map(e => ({ ...e })))

function viewOrder(id: string) {
  const o = orders.find(o => o.id === id)
  if (o) openOrder(o as Order)
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Hold, release and refund buyer-protected funds</p>
      <DatePill />
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="shield" tint="violet" label="Pending escrow"   :value="fmt(89650,{decimals:0})" foot="412 orders"   delta="—"   :up="true" />
      <StatCard icon="check"  tint="green"  label="Released (7d)"    :value="fmt(124300,{decimals:0})" delta="21%"         :up="true" />
      <StatCard icon="x"      tint="rose"   label="Disputed funds"   :value="fmt(6240,{decimals:0})"  foot="34 cases"    delta="5.6%" :up="false" />
      <StatCard icon="clock"  tint="gold"   label="Avg. hold time"   value="1.8 days"                 foot="after delivery" delta="—" :up="true" />
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <h3>Funds in escrow</h3>
        <span class="muted" style="font-size:13px">Admin actions are logged to the audit trail.</span>
      </div>
      <table class="tbl">
        <thead>
          <tr><th>Order</th><th>Buyer</th><th>Seller</th><th>Held for</th><th class="right">Amount</th><th class="right">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="(e, i) in items" :key="e.id">
            <td class="cell-strong" style="cursor:pointer;color:var(--accent)" @click="viewOrder(e.id)">#{{ e.id }}</td>
            <td>{{ e.customer }}</td>
            <td class="muted">{{ adminSellers[i % 5].name }}</td>
            <td class="muted">{{ e.held }}</td>
            <td class="right cell-strong">{{ fmt(e.amount) }}</td>
            <td class="right">
              <div class="center" style="gap:6px;justify-content:flex-end">
                <button class="btn btn-primary btn-sm"><AppIcon name="check" :size="13" /> Release</button>
                <button class="btn btn-ghost btn-sm">Hold</button>
                <button class="btn btn-ghost btn-sm" style="color:var(--danger)">Refund</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
