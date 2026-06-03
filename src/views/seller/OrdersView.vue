<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey } from '@/composables/useLayout'
import { orders } from '@/data'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import type { Order } from '@/types'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const openOrder = inject(OpenOrderKey)!

const tab = ref('All')
const search = ref('')
const tabs = ['All','Pending','Processing','Shipped','Delivered','Cancelled']
const counts: Record<string,number> = { Pending:24, Processing:38, Shipped:56, Delivered:28, Cancelled:10 }

const list = computed(() => {
  let r = tab.value === 'All' ? orders : orders.filter(o => o.delivery === tab.value)
  if (search.value) r = r.filter(o =>
    o.id.toLowerCase().includes(search.value.toLowerCase()) ||
    o.customer.toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})
</script>

<template>
  <div class="view-anim">
    <PageHead title="Orders" sub="Track, confirm and fulfill your orders">
      <div class="center" style="gap:10px">
        <button class="btn btn-ghost"><AppIcon name="download" :size="16" /> Export</button>
        <button class="btn btn-primary"><AppIcon name="plus" :size="16" /> Create order</button>
      </div>
    </PageHead>

    <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
      <div class="seg">
        <button
          v-for="t in tabs" :key="t"
          :class="tab===t?'on':''"
          @click="tab=t"
        >{{ t }}{{ counts[t] ? ` (${counts[t]})` : '' }}</button>
      </div>
      <div class="search">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search by order ID or customer…" />
      </div>
    </div>

    <div class="card card-pad">
      <table class="tbl">
        <thead>
          <tr>
            <th>Order</th><th>Customer</th><th>Product</th>
            <th>Escrow</th><th>Delivery</th><th>Payment</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in list" :key="o.id" @click="openOrder(o as Order)">
            <td>
              <div class="cell-strong">#{{ o.id }}</div>
              <div class="cell-mut">{{ o.date }}</div>
            </td>
            <td>{{ o.customer }}</td>
            <td>
              <div class="prod-cell">
                <AppTile :icon="o.icon" :tint="o.tint" :size="34" />
                <span style="font-size:13.5px">{{ o.product }}</span>
              </div>
            </td>
            <td><AppBadge :status="o.escrow" /></td>
            <td><AppBadge :status="o.delivery" /></td>
            <td><AppBadge :status="o.payment" /></td>
            <td class="right cell-strong">{{ fmt(o.amount) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
