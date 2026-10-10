<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { escrowService } from '@/services/escrow'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const items = ref<any[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)

function heldFor(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return days <= 0 ? 'today' : `${days}d`
}

const held = computed(() => items.value.filter((e) => e.status === 'HELD'))
const released = computed(() => items.value.filter((e) => e.status === 'RELEASED'))
const disputed = computed(() => items.value.filter((e) => e.status === 'DISPUTED'))
const heldTotal = computed(() => held.value.reduce((s, e) => s + Number(e.totalAmount), 0))
const releasedTotal = computed(() => released.value.reduce((s, e) => s + Number(e.totalAmount), 0))
const disputedTotal = computed(() => disputed.value.reduce((s, e) => s + Number(e.totalAmount), 0))

async function load() {
  loading.value = true
  try {
    items.value = (await escrowService.allEscrow()) || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function release(orderId: string) {
  if (!confirm('Release these funds to the seller?')) return
  busy.value = orderId
  try {
    await escrowService.release(orderId, 'Released by admin')
    toast.success('Escrow released')
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = null
  }
}

async function refund(orderId: string) {
  if (!confirm('Refund these funds to the buyer?')) return
  busy.value = orderId
  try {
    await escrowService.refund(orderId, 'Refunded by admin')
    toast.success('Escrow refunded')
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Hold, release and refund buyer-protected funds</p>
      <DatePill />
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="shield" tint="violet" label="Pending escrow" :value="fmt(heldTotal, { decimals: 0 })" :foot="`${held.length} orders`" delta="—" :up="true" />
      <StatCard icon="check" tint="green" label="Released" :value="fmt(releasedTotal, { decimals: 0 })" :foot="`${released.length} orders`" delta="—" :up="true" />
      <StatCard icon="x" tint="rose" label="Disputed funds" :value="fmt(disputedTotal, { decimals: 0 })" :foot="`${disputed.length} cases`" delta="—" :up="false" />
      <StatCard icon="clock" tint="gold" label="Total records" :value="String(items.length)" foot="all escrow" delta="—" :up="true" />
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <h3>Funds in escrow</h3>
        <span class="muted" style="font-size:13px">Admin actions are logged to the audit trail.</span>
      </div>

      <div v-if="loading" style="padding:40px;text-align:center;color:var(--muted)">Loading…</div>
      <div v-else-if="!items.length" style="padding:48px;text-align:center;color:var(--muted)">No escrow transactions yet.</div>

      <table v-else class="tbl">
        <thead>
          <tr><th>Order</th><th>Held for</th><th>Status</th><th class="right">Gross</th><th class="right">Seller net</th><th class="right">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="e in items" :key="e.id">
            <td class="cell-strong">#{{ (e.order?.orderNumber || e.orderId || '').slice(-8) }}</td>
            <td class="muted">{{ heldFor(e.heldAt) }}</td>
            <td><AppBadge :status="e.status === 'HELD' ? 'held' : e.status === 'RELEASED' ? 'released' : e.status === 'REFUNDED' ? 'refunded' : 'disputed'" /></td>
            <td class="right cell-strong">{{ fmt(Number(e.totalAmount)) }}</td>
            <td class="right">{{ fmt(Number(e.sellerNetAmount)) }}</td>
            <td class="right">
              <div v-if="['HELD', 'DISPUTED'].includes(e.status)" class="center" style="gap:6px;justify-content:flex-end">
                <button class="btn btn-primary btn-sm" :disabled="busy === e.orderId" @click="release(e.orderId)"><AppIcon name="check" :size="13" /> Release</button>
                <button class="btn btn-ghost btn-sm" style="color:var(--danger)" :disabled="busy === e.orderId" @click="refund(e.orderId)">Refund</button>
              </div>
              <span v-else class="muted" style="font-size:12.5px">{{ e.status }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
