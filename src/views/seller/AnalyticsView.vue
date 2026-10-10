<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { ordersService } from '@/services/orders'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const loading = ref(false)
const data = ref<any>({ revenue: 0, orderCount: 0, paidCount: 0, completed: 0, avgOrder: 0, productCount: 0, statusCounts: {}, byMonth: [], topProducts: [] })

const chartData = computed(() => (data.value.byMonth || []).map((m: any) => m.revenue))
const chartLabels = computed(() => (data.value.byMonth || []).map((m: any) => m.label))
const maxUnits = computed(() => Math.max(1, ...(data.value.topProducts || []).map((p: any) => p.units)))

const STATUS_TINT: Record<string, string> = {
  PENDING: '#94a3b8', PAID: '#3b82f6', PROCESSING: '#f59e0b', PACKED: '#8b5cf6',
  SHIPPED: '#0ea5e9', DELIVERED: '#16a34a', COMPLETED: '#16a34a', CANCELLED: '#ef4444', REFUNDED: '#ef4444',
}
const statusList = computed(() => Object.entries(data.value.statusCounts || {}).map(([k, v]) => ({ status: k, count: v as number, color: STATUS_TINT[k] || '#94a3b8' })))

async function load() {
  loading.value = true
  try { data.value = await ordersService.merchantAnalytics() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Your store performance</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar" tint="green" label="Revenue" :value="fmt(data.revenue, { decimals: 0 })" delta="" :up="true" />
      <StatCard icon="box" tint="blue" label="Orders" :value="String(data.orderCount)" delta="" :up="true" />
      <StatCard icon="check" tint="violet" label="Completed" :value="String(data.completed)" delta="" :up="true" />
      <StatCard icon="receipt" tint="gold" label="Avg. order" :value="fmt(data.avgOrder, { decimals: 0 })" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>

    <template v-else>
      <div class="grid" style="grid-template-columns:1.5fr 1fr;align-items:start;margin-bottom:var(--gap)">
        <div class="card card-pad">
          <div class="card-head"><h3>Revenue by month</h3></div>
          <BarChart :data="chartData" :labels="chartLabels" />
          <div class="grid" style="grid-template-columns:repeat(2,1fr);margin-top:18px;border-top:1px solid var(--border-2);padding-top:14px">
            <div style="text-align:center"><div class="cell-strong" style="font-size:15px">{{ data.paidCount }}</div><div class="muted" style="font-size:12px">Paid orders</div></div>
            <div style="text-align:center"><div class="cell-strong" style="font-size:15px">{{ data.productCount }}</div><div class="muted" style="font-size:12px">Products listed</div></div>
          </div>
        </div>

        <div class="card card-pad">
          <div class="card-head"><h3>Order status</h3></div>
          <div v-if="!statusList.length" class="muted" style="padding:24px;text-align:center">No orders yet</div>
          <div v-else style="display:flex;flex-direction:column;gap:10px;margin-top:6px">
            <div v-for="s in statusList" :key="s.status" class="between">
              <div class="center" style="gap:8px"><span :style="{ background: s.color, width:'9px', height:'9px', borderRadius:'50%', display:'inline-block' }" /><span style="font-size:13.5px;text-transform:capitalize">{{ s.status.toLowerCase() }}</span></div>
              <span class="cell-strong">{{ s.count }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Top products</h3></div>
        <div v-if="!data.topProducts.length" style="text-align:center;padding:40px 20px">
          <AppTile icon="box" tint="slate" :size="44" style="margin:0 auto 12px" />
          <p class="muted" style="margin:0">No sales yet — your best sellers will appear here.</p>
        </div>
        <table v-else class="tbl">
          <thead><tr><th>Product</th><th>Units sold</th><th></th><th class="right">Revenue</th></tr></thead>
          <tbody>
            <tr v-for="(p, i) in data.topProducts" :key="i">
              <td class="cell-strong">{{ p.name }}</td>
              <td>{{ p.units }}</td>
              <td style="width:40%">
                <div style="height:8px;border-radius:6px;background:var(--surface-3);overflow:hidden">
                  <div :style="{ width: (p.units / maxUnits * 100) + '%', height:'100%', background:'var(--accent)' }" />
                </div>
              </td>
              <td class="right cell-strong">{{ fmt(p.revenue) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
