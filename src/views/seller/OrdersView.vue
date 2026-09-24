<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { ordersService } from '@/services/orders'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const loading = ref(true)
const orders = ref<any[]>([])
const updating = ref<string | null>(null)

const tab = ref('All')
const search = ref('')
const tabs = ['All','Pending','Processing','Shipped','Delivered','Cancelled']

// ── Status update modal ──────────────────────────────────────────────────────
const statusModal = ref<{ order: any; newStatus: string } | null>(null)
const statusBusy = ref(false)
const statusError = ref('')

// Allowed transitions for seller (uppercase to match backend OrderStatus enum)
const STATUS_FLOW: Record<string, string[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  COMPLETED: [],
  CANCELLED: [],
}

function openStatusModal(order: any, newStatus: string) {
  statusModal.value = { order, newStatus }
  statusBusy.value = false
  statusError.value = ''
}

function closeStatusModal() {
  if (!statusBusy.value) statusModal.value = null
}

async function confirmStatusUpdate() {
  if (!statusModal.value || statusBusy.value) return
  statusBusy.value = true
  statusError.value = ''
  const { order, newStatus } = statusModal.value
  try {
    await ordersService.sellerUpdateStatus(order._id, newStatus)
    order.badge = newStatus
    order.delivery = newStatus
    statusModal.value = null
  } catch (e: any) {
    statusError.value = e?.response?.data?.message ?? 'Failed to update status. Please try again.'
  } finally {
    statusBusy.value = false
  }
}

onMounted(async () => {
  try {
    const res = await ordersService.sellerList({ limit: 100 })
    const list = Array.isArray(res?.data) ? res.data : []
    orders.value = list.map((o: any) => {
      const status = o.status ?? 'PENDING'
      return {
        _id: o.id,
        id: o.orderNumber ?? o.id,
        customer: o.buyer?.firstName ? `${o.buyer.firstName} ${o.buyer.lastName}` : 'Customer',
        product: o.items?.[0]?.name ?? 'Order',
        amount: Number(o.totalAmount ?? 0),
        badge: status,
        delivery: status,
        date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '',
        tint: 'slate',
      }
    })
  } catch { /* leave empty */ }
  loading.value = false
})

const counts = computed(() => {
  const m: Record<string, number> = {}
  orders.value.forEach(o => { m[o.delivery] = (m[o.delivery] ?? 0) + 1 })
  return m
})

const list = computed(() => {
  let r = tab.value === 'All' ? orders.value : orders.value.filter(o => o.delivery === tab.value.toUpperCase())
  if (search.value) r = r.filter(o =>
    (o.id ?? '').toLowerCase().includes(search.value.toLowerCase()) ||
    (o.customer ?? '').toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})

function statusColor(s: string) {
  const map: Record<string, string> = {
    PENDING:'gold', PROCESSING:'blue', SHIPPED:'violet',
    DELIVERED:'green', COMPLETED:'green', CANCELLED:'rose',
  }
  return map[s] ?? 'slate'
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Orders" sub="Track, confirm and fulfill your orders">
      <div class="center" style="gap:10px">
        <button class="btn btn-ghost"><AppIcon name="download" :size="16" /> Export</button>
        <button class="btn btn-primary"><AppIcon name="plus" :size="16" /> Create order</button>
      </div>
    </PageHead>

    <!-- Loading -->
    <div v-if="loading" class="empty" style="padding:60px 0">Loading orders...</div>

    <template v-else>
      <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
        <div class="seg">
          <button v-for="t in tabs" :key="t" :class="tab===t?'on':''" @click="tab=t">
            {{ t }}<span v-if="counts[t.toUpperCase()]" style="margin-left:6px;font-size:11px;opacity:.7">({{ counts[t.toUpperCase()] }})</span>
          </button>
        </div>
        <div class="search" style="min-width:240px">
          <AppIcon name="search" :size="16" />
          <input v-model="search" placeholder="Search orders or customers…" />
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="list.length === 0" class="empty" style="padding:60px 0">
        <div class="empty-icon"><AppIcon name="bag" :size="32" /></div>
        <h4>No orders found</h4>
        <p>Your orders will appear once customers start purchasing.</p>
      </div>

      <div class="card card-pad" v-else>
        <table class="tbl">
          <thead>
            <tr><th>Order ID</th><th>Customer</th><th>Product</th><th>Date</th><th>Status</th><th class="right">Amount</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="o in list" :key="o.id">
              <td><div class="cell-strong" style="font-family:ui-monospace,monospace">#{{ o.id }}</div></td>
              <td>{{ o.customer }}</td>
              <td>{{ o.product }}</td>
              <td class="cell-mut">{{ o.date }}</td>
              <td><AppBadge :status="o.badge" /></td>
              <td class="right" style="font-weight:800;font-family:var(--font-head)">{{ fmt(o.amount) }}</td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <template v-if="STATUS_FLOW[o.badge]?.length">
                    <button
                      v-for="next in STATUS_FLOW[o.badge]"
                      :key="next"
                      class="btn btn-sm"
                      :class="next === 'CANCELLED' ? 'btn-ghost' : 'btn-primary'"
                      @click="openStatusModal(o, next)"
                    >
                      {{ next === 'CANCELLED' ? 'Cancel' : next }}
                    </button>
                  </template>
                  <span v-else class="cell-mut" style="font-size:12px">—</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── Status Update Confirmation Modal ──────────────────────────────── -->
    <Teleport to="body">
      <template v-if="statusModal">
        <div class="modal-scrim" @click="closeStatusModal" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:400px;width:100%">
            <div class="between" style="margin-bottom:20px">
              <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">Update Order Status</h3>
              <button class="icon-btn" @click="closeStatusModal"><AppIcon name="x" /></button>
            </div>

            <div style="padding:16px;background:var(--surface-2);border-radius:12px;margin-bottom:20px">
              <div style="font-size:14px;font-weight:700;color:var(--ink);margin-bottom:4px">#{{ statusModal.order.id }}</div>
              <div style="font-size:13px;color:var(--muted)">{{ statusModal.order.product }} · {{ statusModal.order.customer }}</div>
            </div>

            <div style="text-align:center;margin-bottom:20px">
              <div style="font-size:13px;color:var(--muted);margin-bottom:8px">Current status</div>
              <AppBadge :status="statusModal.order.badge" />
              <div style="margin:12px 0;font-size:20px;color:var(--muted-2)">→</div>
              <div style="font-size:13px;color:var(--muted);margin-bottom:8px">New status</div>
              <AppBadge :status="statusModal.newStatus" />
            </div>

            <div v-if="statusError" style="padding:10px 14px;background:#fef2f2;border-radius:10px;font-size:13px;color:#dc2626;margin-bottom:16px">
              {{ statusError }}
            </div>

            <div class="between" style="gap:10px">
              <button class="btn btn-ghost" style="flex:1" @click="closeStatusModal">Cancel</button>
              <button
                class="btn btn-primary"
                style="flex:1"
                :disabled="statusBusy"
                @click="confirmStatusUpdate"
              >
                <AppIcon v-if="statusBusy" name="sparkles" :size="15" />
                <AppIcon v-else name="check" :size="15" />
                {{ statusBusy ? 'Updating…' : 'Confirm' }}
              </button>
            </div>
          </div>
        </div>
      </template>
    </Teleport>
  </div>
</template>
