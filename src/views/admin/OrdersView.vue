<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import { adminService, type AdminOrder } from '@/services/admin'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import type { Order } from '@/types'

const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const openOrder = inject(OpenAdminOrderKey)!

const loading = ref(true)
const error   = ref('')

const tab    = ref('All')
const search = ref('')
const tabs   = ['All','Pending','Processing','Shipped','Delivered','Cancelled']

const orders = ref<AdminOrder[]>([])

const list = computed(() => {
  let r = tab.value === 'All' ? orders.value : orders.value.filter(o => o.status === tab.value)
  if (search.value) r = r.filter(o =>
    (o.orderNumber || o.id).toLowerCase().includes(search.value.toLowerCase()) ||
    (o.buyer ? `${o.buyer.firstName} ${o.buyer.lastName}` : '').toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    orders.value = await adminService.getOrders()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load orders'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function openOrderDrawer(o: AdminOrder) {
  openOrder({
    id: o.orderNumber || o.id,
    customer: o.buyer ? `${o.buyer.firstName} ${o.buyer.lastName}` : 'Unknown',
    product: o.items?.[0]?.name || 'Product',
    icon: 'box',
    tint: 'blue',
    amount: o.totalAmount,
    date: new Date(o.createdAt).toLocaleDateString(),
    time: new Date(o.createdAt).toLocaleTimeString(),
    escrow: 'escrow',
    delivery: o.status,
    payment: o.payment?.status || 'Pending',
  } as Order)
}
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading orders…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load orders</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ orders.length }} orders processed</p>
        <button class="btn btn-primary" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
      </div>

      <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
        <div class="seg">
          <button v-for="t in tabs" :key="t" :class="tab===t?'on':''" @click="tab=t">{{ t }}</button>
        </div>
        <div class="search">
          <AppIcon name="search" :size="17" />
          <input v-model="search" placeholder="Search by order ID or buyer…" />
        </div>
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr>
              <th>Order</th><th>Customer</th><th>Items</th>
              <th>Delivery</th><th>Payment</th>
              <th class="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in list" :key="o.id" @click="openOrderDrawer(o)">
              <td>
                <div class="cell-strong">#{{ o.orderNumber || o.id }}</div>
                <div class="cell-mut">{{ new Date(o.createdAt).toLocaleDateString() }}</div>
              </td>
              <td>{{ o.buyer ? `${o.buyer.firstName} ${o.buyer.lastName}` : 'Unknown' }}</td>
              <td class="muted">{{ o.items?.map(i => i.name).join(', ') || '—' }}</td>
              <td><AppBadge :status="o.status" /></td>
              <td><AppBadge :status="o.payment?.status || 'pending'" /></td>
              <td class="right cell-strong">{{ fmt(o.totalAmount) }}</td>
            </tr>
            <tr v-if="list.length === 0">
              <td colspan="6" style="text-align:center;padding:40px;color:var(--muted)">No orders found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
