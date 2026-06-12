<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const tab = ref('All')
const search = ref('')
const tabs = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
const raw = ref<any[]>([])
const loading = ref(false)

const DELIVERY: Record<string, string> = { PENDING: 'Pending', PAID: 'Processing', PROCESSING: 'Processing', PACKED: 'Processing', SHIPPED: 'Shipped', DELIVERED: 'Delivered', COMPLETED: 'Delivered', CANCELLED: 'Cancelled', REFUNDED: 'Cancelled', DISPUTED: 'Processing' }

const mapped = computed(() =>
  raw.value.map((o) => ({
    id: o.orderNumber || o.id,
    date: new Date(o.createdAt).toLocaleDateString(),
    customer: o.buyer ? `${o.buyer.firstName ?? ''} ${o.buyer.lastName ?? ''}`.trim() || 'Customer' : 'Customer',
    escrow: ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED'].includes(o.status) ? 'held' : o.status === 'COMPLETED' ? 'released' : o.status === 'DISPUTED' ? 'flagged' : '—',
    delivery: DELIVERY[o.status] || 'Pending',
    payment: o.payment?.status || (o.status === 'PENDING' ? 'PENDING' : 'PAID'),
    amount: Number(o.totalAmount),
  })),
)

const list = computed(() => {
  let r = tab.value === 'All' ? mapped.value : mapped.value.filter((o) => o.delivery === tab.value)
  if (search.value) {
    const q = search.value.toLowerCase()
    r = r.filter((o) => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q))
  }
  return r
})

async function load() {
  loading.value = true
  try { raw.value = (await adminService.orders()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ raw.length }} orders across the platform</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
      <div class="seg"><button v-for="t in tabs" :key="t" :class="tab === t ? 'on' : ''" @click="tab = t">{{ t }}</button></div>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search by order ID or buyer…" /></div>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px;color:var(--muted)">No orders found.</div>
    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Order</th><th>Customer</th><th>Escrow</th><th>Delivery</th><th>Payment</th><th class="right">Amount</th></tr>
        </thead>
        <tbody>
          <tr v-for="o in list" :key="o.id">
            <td><div class="cell-strong">#{{ o.id }}</div><div class="cell-mut">{{ o.date }}</div></td>
            <td>{{ o.customer }}</td>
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
