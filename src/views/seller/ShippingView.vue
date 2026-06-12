<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { ordersService } from '@/services/orders'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import PageHead from '@/components/PageHead.vue'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const raw = ref<any[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)
const tab = ref('To dispatch')
const tabs = ['To dispatch', 'In transit', 'Delivered', 'All']

const DISPATCH = ['PAID', 'PROCESSING', 'PACKED']
const TRANSIT = ['SHIPPED']
const DONE = ['DELIVERED', 'COMPLETED']

const orders = computed(() =>
  raw.value
    .filter((o) => o.status !== 'PENDING' && o.status !== 'CANCELLED' && o.status !== 'REFUNDED')
    .map((o) => ({
      id: o.id,
      number: o.orderNumber,
      customer: `${o.buyer?.firstName ?? ''} ${o.buyer?.lastName ?? ''}`.trim() || 'Customer',
      status: o.status,
      tracking: o.shipment?.trackingCode ? o.shipment.trackingCode.slice(-8).toUpperCase() : '—',
      amount: Number(o.totalAmount),
      created: new Date(o.createdAt).toLocaleDateString(),
    })),
)

const list = computed(() => {
  if (tab.value === 'All') return orders.value
  if (tab.value === 'To dispatch') return orders.value.filter((o) => DISPATCH.includes(o.status))
  if (tab.value === 'In transit') return orders.value.filter((o) => TRANSIT.includes(o.status))
  return orders.value.filter((o) => DONE.includes(o.status))
})

const counts = computed(() => ({
  dispatch: orders.value.filter((o) => DISPATCH.includes(o.status)).length,
  transit: orders.value.filter((o) => TRANSIT.includes(o.status)).length,
  delivered: orders.value.filter((o) => DONE.includes(o.status)).length,
  total: orders.value.length,
}))

function nextAction(status: string): { label: string; to: string } | null {
  if (status === 'PAID' || status === 'PROCESSING') return { label: 'Mark packed', to: 'PACKED' }
  if (status === 'PACKED') return { label: 'Mark shipped', to: 'SHIPPED' }
  return null
}

async function advance(o: any) {
  const act = nextAction(o.status)
  if (!act) return
  busy.value = o.id
  try {
    await ordersService.updateStatus(o.id, act.to)
    toast.success(`Order marked ${act.to.toLowerCase()}`)
    await load()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { busy.value = null }
}

async function load() {
  loading.value = true
  try { raw.value = (await ordersService.merchantOrders()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <PageHead title="Shipping & Delivery" sub="Fulfil orders and track deliveries">
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="box"   tint="gold"  label="Awaiting dispatch" :value="String(counts.dispatch)" delta="" :up="true" />
      <StatCard icon="truck" tint="blue"  label="In transit"        :value="String(counts.transit)"  delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Delivered"         :value="String(counts.delivered)" delta="" :up="true" />
      <StatCard icon="layers" tint="violet" label="Total shipments" :value="String(counts.total)"     delta="" :up="true" />
    </div>

    <div class="seg" style="margin-bottom:16px">
      <button v-for="t in tabs" :key="t" :class="tab === t ? 'on' : ''" @click="tab = t">{{ t }}</button>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>

    <div v-else-if="!list.length" class="card card-pad" style="display:grid;place-items:center;padding:56px;text-align:center">
      <AppTile icon="truck" tint="slate" :size="52" :radius="15" />
      <h3 style="margin-top:16px;font-size:18px">{{ tab === 'To dispatch' ? 'Nothing to dispatch' : 'No shipments here' }}</h3>
      <p class="muted" style="max-width:340px;margin-top:8px;line-height:1.6">Paid orders appear here for fulfilment. Mark them packed, then shipped — a rider handles delivery.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Order</th><th>Customer</th><th>Tracking</th><th>Status</th><th class="right">Amount</th><th class="right">Action</th></tr></thead>
        <tbody>
          <tr v-for="o in list" :key="o.id">
            <td><div class="cell-strong">#{{ String(o.number).slice(-8) }}</div><div class="cell-mut">{{ o.created }}</div></td>
            <td>{{ o.customer }}</td>
            <td style="font-family:ui-monospace,monospace;font-size:12.5px">{{ o.tracking }}</td>
            <td><AppBadge :status="o.status.toLowerCase()" /></td>
            <td class="right cell-strong">{{ fmt(o.amount) }}</td>
            <td class="right">
              <button v-if="nextAction(o.status)" class="btn btn-primary btn-sm" :disabled="busy === o.id" @click="advance(o)">
                {{ nextAction(o.status)!.label }}
              </button>
              <span v-else-if="TRANSIT.includes(o.status)" class="muted" style="font-size:12.5px">With rider</span>
              <span v-else class="muted" style="font-size:12.5px">Delivered</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
