<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import { adminSellers } from '@/data/admin'
import { orders } from '@/data'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import type { Order } from '@/types'

const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const openOrder = inject(OpenAdminOrderKey)!

const tab    = ref('All')
const search = ref('')
const tabs   = ['All','Pending','Processing','Shipped','Delivered','Cancelled']

const list = computed(() => {
  let r = tab.value === 'All' ? orders : orders.filter(o => o.delivery === tab.value)
  if (search.value) r = r.filter(o =>
    o.id.toLowerCase().includes(search.value.toLowerCase()) ||
    o.customer.toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})

const sellerFor = (i: number) => adminSellers[i % 5].name
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">2,543 orders processed this period</p>
      <button class="btn btn-primary"><AppIcon name="download" :size="16" /> Export</button>
    </div>

    <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
      <div class="seg">
        <button v-for="t in tabs" :key="t" :class="tab===t?'on':''" @click="tab=t">{{ t }}</button>
      </div>
      <div class="search">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search by order ID, buyer or seller…" />
      </div>
    </div>

    <div class="card card-pad">
      <table class="tbl">
        <thead>
          <tr>
            <th>Order</th><th>Customer</th><th>Seller</th>
            <th>Escrow</th><th>Delivery</th><th>Payment</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(o, i) in list" :key="o.id" @click="openOrder(o as Order)">
            <td>
              <div class="cell-strong">#{{ o.id }}</div>
              <div class="cell-mut">{{ o.date }}</div>
            </td>
            <td>{{ o.customer }}</td>
            <td class="muted">{{ sellerFor(i) }}</td>
            <td><AppBadge :status="o.escrow === 'disputed' ? 'flagged' : o.escrow === 'escrow' ? 'held' : o.escrow" /></td>
            <td><AppBadge :status="o.delivery" /></td>
            <td><AppBadge :status="o.payment" /></td>
            <td class="right cell-strong">{{ fmt(o.amount) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
