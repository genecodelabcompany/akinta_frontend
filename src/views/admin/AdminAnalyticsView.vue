<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const data = ref<any>({ gmv: 0, commission: 0, payouts: 0, refunds: 0, escrowHeld: 0, orderCount: 0, avgOrder: 0, byMonth: [] })
const loading = ref(false)

const chartData = computed(() => (data.value.byMonth || []).map((m: any) => m.gmv))
const chartLabels = computed(() => (data.value.byMonth || []).map((m: any) => m.label))

async function load() {
  loading.value = true
  try { data.value = await adminService.analytics() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Platform revenue & money-flow analytics</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar" tint="green" label="GMV" :value="fmt(data.gmv, { decimals: 0 })" delta="" :up="true" />
      <StatCard icon="receipt" tint="blue" label="Platform commission" :value="fmt(data.commission, { decimals: 0 })" delta="" :up="true" />
      <StatCard icon="wallet" tint="violet" label="Seller payouts" :value="fmt(data.payouts, { decimals: 0 })" delta="" :up="true" />
      <StatCard icon="x" tint="rose" label="Refunds" :value="fmt(data.refunds, { decimals: 0 })" delta="" :up="false" />
    </div>

    <div class="grid" style="grid-template-columns:1.4fr 1fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head"><h3>GMV by month</h3></div>
        <BarChart :data="chartData" :labels="chartLabels" />
        <div class="grid" style="grid-template-columns:repeat(2,1fr);margin-top:18px;border-top:1px solid var(--border-2);padding-top:14px">
          <div style="text-align:center"><div class="cell-strong" style="font-size:15px">{{ data.orderCount }}</div><div class="muted" style="font-size:12px">Paid orders</div></div>
          <div style="text-align:center"><div class="cell-strong" style="font-size:15px">{{ fmt(data.avgOrder, { decimals: 0 }) }}</div><div class="muted" style="font-size:12px">Avg. order</div></div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Money in escrow</h3></div>
        <div style="text-align:center;padding:24px 0">
          <div style="font-family:var(--font-head);font-size:34px;font-weight:900;color:var(--accent)">{{ fmt(data.escrowHeld, { decimals: 0 }) }}</div>
          <div class="muted" style="margin-top:6px">Currently held & buyer-protected</div>
        </div>
        <div class="muted" style="font-size:12.5px;line-height:1.6;border-top:1px solid var(--border-2);padding-top:12px">
          Commission is KINTA's revenue; payouts go to sellers on delivery release; refunds return to buyers on disputes/cancellations.
        </div>
      </div>
    </div>
  </div>
</template>
