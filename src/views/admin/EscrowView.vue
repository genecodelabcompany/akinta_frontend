<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'
import api from '@/services/api'
import type { Order } from '@/types'

interface EscrowEntry {
  id: string
  orderId: string
  status: string
  totalAmount: number
  currency: string
  createdAt: string
  order: { orderNumber: string; status: string } | null
  buyer: { firstName: string; lastName: string } | null
}


const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const openOrder = inject(OpenAdminOrderKey)!

const loading = ref(true)
const error   = ref('')

const escrows = ref<EscrowEntry[]>([])

const totalEscrow = computed(() => escrows.value.reduce((s, e) => s + Number(e.totalAmount), 0))

async function release(orderId: string) {
  try {
    await api.post(`/escrow/${orderId}/release`, { notes: 'Released by admin' })
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to release escrow')
  }
}

async function refund(orderId: string) {
  try {
    await api.post(`/escrow/${orderId}/refund`, { notes: 'Forced refund by admin' })
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to refund')
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/escrow/admin')
    escrows.value = data.data || data
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load escrow data'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function viewEscrow(e: EscrowEntry) {
  openOrder({
    id: e.order?.orderNumber || e.orderId,
    customer: e.buyer ? `${e.buyer.firstName} ${e.buyer.lastName}` : 'Unknown',
    product: 'Seller',
    icon: 'shield',
    tint: 'violet',
    amount: Number(e.totalAmount),
    date: new Date(e.createdAt).toLocaleDateString(),
    time: new Date(e.createdAt).toLocaleTimeString(),
    escrow: e.status,
    delivery: e.order?.status || '—',
    payment: 'Escrow',
  } as Order)
}

</script>


<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading escrow data…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load escrow data</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Hold, release and refund buyer-protected funds</p>
        <DatePill />
      </div>

      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="shield" tint="violet" label="Pending escrow"   :value="fmt(totalEscrow,{decimals:0})" :foot="`${escrows.length} orders`" delta="—"   :up="true" />
        <StatCard icon="check"  tint="green"  label="Released (7d)"    value="—" delta="—" :up="true" />
        <StatCard icon="x"      tint="rose"   label="Disputed funds"   value="—"  delta="—" :up="false" />
        <StatCard icon="clock"  tint="gold"   label="Avg. hold time"   value="—" delta="—" :up="true" />
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>Funds in escrow</h3>
          <span class="muted" style="font-size:13px">Admin actions are logged to the audit trail.</span>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Order</th><th>Buyer / Seller</th><th>Status</th><th class="right">Amount</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="e in escrows" :key="e.id">
              <td class="cell-strong" style="cursor:pointer;color:var(--accent)" @click="viewEscrow(e)">#{{ e.order?.orderNumber || e.orderId }}</td>
              <td>
                <div>{{ e.buyer ? `${e.buyer.firstName} ${e.buyer.lastName}` : 'Unknown' }}</div>
                <div class="muted" style="font-size:11px">Seller</div>

              </td>
              <td><AppBadge :status="e.status" /></td>
              <td class="right cell-strong">{{ fmt(Number(e.totalAmount)) }}</td>
              <td class="right">
                <div v-if="e.status === 'HELD' || e.status === 'DISPUTED'" class="center" style="gap:6px;justify-content:flex-end">
                  <button class="btn btn-primary btn-sm" @click="release(e.orderId)"><AppIcon name="check" :size="13" /> Release</button>
                  <button class="btn btn-ghost btn-sm" style="color:var(--danger)" @click="refund(e.orderId)">Refund</button>
                </div>
                <span v-else class="muted" style="font-size:12px">{{ e.status }}</span>
              </td>
            </tr>
            <tr v-if="escrows.length === 0">
              <td colspan="5" style="text-align:center;padding:40px;color:var(--muted)">No escrow transactions found.</td>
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
