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
const busy = ref<string | null>(null)

function ageOf(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return days <= 0 ? 'today' : `${days}d`
}

const disputes = computed(() =>
  raw.value.map((d) => ({
    id: d.id,
    order: d.order?.orderNumber || d.orderId,
    reason: d.reason,
    age: ageOf(d.createdAt),
    status: String(d.status || '').toLowerCase(),
    amount: Number(d.order?.totalAmount || 0),
    open: ['OPEN', 'UNDER_REVIEW'].includes(d.status),
  })),
)

const openCount = computed(() => disputes.value.filter((d) => d.open).length)
const disputedFunds = computed(() => disputes.value.filter((d) => d.open).reduce((s, d) => s + d.amount, 0))

async function load() {
  loading.value = true
  try { raw.value = (await adminService.disputes()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)

async function resolve(id: string, outcome: 'RESOLVED_BUYER' | 'RESOLVED_SELLER') {
  const label = outcome === 'RESOLVED_BUYER' ? 'refund the buyer' : 'release to the seller'
  if (!confirm(`Resolve this dispute and ${label}?`)) return
  busy.value = id
  try {
    await adminService.resolveDispute(id, outcome, `Resolved by admin (${outcome})`)
    toast.success('Dispute resolved')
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
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ openCount }} open case(s) requiring resolution</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="help" tint="rose" label="Open cases" :value="String(openCount)" delta="" :up="false" />
      <StatCard icon="check" tint="green" label="Total cases" :value="String(disputes.length)" delta="" :up="true" />
      <StatCard icon="dollar" tint="violet" label="Funds in dispute" :value="fmt(disputedFunds, { decimals: 0 })" foot="held" delta="" :up="true" />
      <StatCard icon="clock" tint="gold" label="Resolved" :value="String(disputes.length - openCount)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!disputes.length" class="card card-pad" style="text-align:center;padding:48px;color:var(--muted)">No disputes 🎉</div>
    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Case</th><th>Order</th><th>Reason</th><th>Age</th><th>Status</th><th class="right">Amount</th><th class="right">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="d in disputes" :key="d.id">
            <td class="cell-strong">{{ d.id.slice(-6) }}</td>
            <td class="muted">#{{ (d.order || '').slice(-8) }}</td>
            <td>{{ d.reason }}</td>
            <td class="muted">{{ d.age }}</td>
            <td><AppBadge :status="d.status" /></td>
            <td class="right cell-strong">{{ fmt(d.amount) }}</td>
            <td class="right">
              <div v-if="d.open" class="center" style="gap:6px;justify-content:flex-end">
                <button class="btn btn-ghost btn-sm" :disabled="busy === d.id" @click="resolve(d.id, 'RESOLVED_BUYER')">Refund buyer</button>
                <button class="btn btn-primary btn-sm" :disabled="busy === d.id" @click="resolve(d.id, 'RESOLVED_SELLER')">Release seller</button>
              </div>
              <span v-else class="muted" style="font-size:12.5px">Closed</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
