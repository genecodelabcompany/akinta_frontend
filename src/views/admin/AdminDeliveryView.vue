<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const raw = ref<any[]>([])
const loading = ref(false)
const tab = ref('All')
const tabs = ['All', 'Available', 'In transit', 'Delivered', 'Failed']

const STATUS_LABEL: Record<string, string> = {
  AVAILABLE: 'Available', ASSIGNED: 'Assigned', ACCEPTED: 'Accepted',
  PICKED_UP: 'Picked up', IN_TRANSIT: 'In transit', DELIVERED: 'Delivered', FAILED: 'Failed', CANCELLED: 'Cancelled',
}
const TAB_MATCH: Record<string, string[]> = {
  Available: ['AVAILABLE'], 'In transit': ['ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'], Delivered: ['DELIVERED'], Failed: ['FAILED', 'CANCELLED'],
}

const jobs = computed(() =>
  raw.value.map((j) => ({
    order: j.shipment?.order?.orderNumber || j.id,
    rider: j.rider?.user ? `${j.rider.user.firstName ?? ''} ${j.rider.user.lastName ?? ''}`.trim() : 'Unassigned',
    rawStatus: j.status,
    status: STATUS_LABEL[j.status] || j.status,
    earn: Number(j.earnAmount || 0),
    fee: Number(j.platformFee || 0),
    created: new Date(j.createdAt).toLocaleDateString(),
  })),
)
const list = computed(() => (tab.value === 'All' ? jobs.value : jobs.value.filter((j) => (TAB_MATCH[tab.value] || []).includes(j.rawStatus))))

const available = computed(() => jobs.value.filter((j) => j.rawStatus === 'AVAILABLE').length)
const inTransit = computed(() => jobs.value.filter((j) => ['ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'].includes(j.rawStatus)).length)
const delivered = computed(() => jobs.value.filter((j) => j.rawStatus === 'DELIVERED').length)
const riderPayouts = computed(() => jobs.value.filter((j) => j.rawStatus === 'DELIVERED').reduce((s, j) => s + j.earn, 0))

async function load() {
  loading.value = true
  try { raw.value = (await adminService.logistics()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Fulfilment network</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="box" tint="slate" label="Available jobs" :value="String(available)" delta="" :up="true" />
      <StatCard icon="truck" tint="blue" label="In transit" :value="String(inTransit)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Delivered" :value="String(delivered)" delta="" :up="true" />
      <StatCard icon="dollar" tint="gold" label="Rider payouts" :value="fmt(riderPayouts, { decimals: 0 })" delta="" :up="true" />
    </div>

    <div class="seg" style="margin-bottom:16px">
      <button v-for="t in tabs" :key="t" :class="tab === t ? 'on' : ''" @click="tab = t">{{ t }}</button>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppIcon name="truck" :size="40" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No delivery jobs</h3>
      <p class="cell-mut" style="margin:0">Delivery jobs are created automatically when orders are paid.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Order</th><th>Rider</th><th>Status</th><th class="right">Rider earns</th><th class="right">Platform fee</th><th class="right">Created</th></tr></thead>
        <tbody>
          <tr v-for="(j, i) in list" :key="i">
            <td class="cell-strong">#{{ String(j.order).slice(-8) }}</td>
            <td>{{ j.rider }}</td>
            <td><AppBadge :status="j.status" /></td>
            <td class="right cell-strong">{{ fmt(j.earn) }}</td>
            <td class="right muted">{{ fmt(j.fee) }}</td>
            <td class="right muted">{{ j.created }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
