<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey } from '@/composables/useLayout'
import { ordersService } from '@/services/orders'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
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
const tabs = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
const raw = ref<any[]>([])
const loading = ref(false)

// Map API order status → the drawer/badge delivery label.
const DELIVERY: Record<string, string> = {
  PENDING: 'Pending', PAID: 'Processing', PROCESSING: 'Processing', PACKED: 'Processing',
  SHIPPED: 'Shipped', DELIVERED: 'Delivered', COMPLETED: 'Delivered',
  CANCELLED: 'Cancelled', REFUNDED: 'Cancelled', DISPUTED: 'Processing',
}
const TINTS = ['green', 'blue', 'gold', 'violet', 'rose', 'teal']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTS[h % TINTS.length] }

const mapped = computed(() =>
  raw.value.map((o) => {
    const first = o.items?.[0]
    const extra = (o.items?.length || 0) - 1
    return {
      id: o.orderNumber || o.id,
      _id: o.id,
      _status: o.status,
      date: new Date(o.createdAt).toLocaleDateString(),
      customer: o.buyer ? `${o.buyer.firstName ?? ''} ${o.buyer.lastName ?? ''}`.trim() || 'Customer' : 'Customer',
      product: first ? `${first.name}${extra > 0 ? ` +${extra} more` : ''}` : '—',
      icon: 'pkg',
      tint: tintFor(o.id),
      amount: Number(o.totalAmount),
      escrow: ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED'].includes(o.status) ? 'held' : o.status === 'COMPLETED' ? 'released' : o.status === 'DISPUTED' ? 'disputed' : '—',
      delivery: DELIVERY[o.status] || 'Pending',
      payment: o.payment?.status || (o.status === 'PENDING' ? 'PENDING' : 'PAID'),
    }
  }),
)

const counts = computed(() => {
  const c: Record<string, number> = {}
  for (const o of mapped.value) c[o.delivery] = (c[o.delivery] || 0) + 1
  return c
})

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
  try {
    raw.value = (await ordersService.merchantOrders()) || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const SELLER_NEXT = ['PROCESSING', 'PACKED', 'SHIPPED']
async function setStatus(orderId: string, status: string) {
  try {
    await ordersService.updateStatus(orderId, status)
    toast.success(`Order marked ${status.toLowerCase()}`)
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  }
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Orders" sub="Track, confirm and fulfill your orders">
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </PageHead>

    <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
      <div class="seg">
        <button v-for="t in tabs" :key="t" :class="tab === t ? 'on' : ''" @click="tab = t">
          {{ t }}{{ counts[t] ? ` (${counts[t]})` : '' }}
        </button>
      </div>
      <div class="search">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search by order ID or customer…" />
      </div>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading orders…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppTile icon="cart" tint="slate" :size="44" style="margin:0 auto 14px" />
      <h3 style="margin:0 0 6px">No orders yet</h3>
      <p class="cell-mut" style="margin:0">Orders placed against your store will appear here.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr>
            <th>Order</th><th>Customer</th><th>Product</th>
            <th>Escrow</th><th>Delivery</th><th>Payment</th>
            <th class="right">Amount</th><th class="right">Fulfil</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in list" :key="o._id">
            <td @click="openOrder(o as unknown as Order)" style="cursor:pointer">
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
            <td class="right">
              <select
                class="form-input"
                style="padding:6px 8px;font-size:12.5px;width:auto"
                :value="''"
                @change="(e:any) => { if (e.target.value) setStatus(o._id, e.target.value); e.target.value='' }"
                @click.stop
              >
                <option value="">Update…</option>
                <option v-for="s in SELLER_NEXT" :key="s" :value="s">{{ s }}</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
