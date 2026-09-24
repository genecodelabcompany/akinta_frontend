<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { ordersService } from '@/services/orders'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import DatePill from '@/components/DatePill.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const loading = ref(true)
const totalRevenue = ref(0)
const totalOrders = ref(0)
const avgOrderValue = ref(0)
const revenueByMonth = ref<{ labels: string[]; data: number[] }>({ labels: [], data: [] })

onMounted(async () => {
  try {
    const res = await ordersService.sellerList({ limit: 500 })
    const orders = Array.isArray(res?.data) ? res.data : []
    totalOrders.value = orders.length
    totalRevenue.value = orders.reduce((s: number, o: any) => s + Number(o.totalAmount ?? 0), 0)
    avgOrderValue.value = totalOrders.value > 0 ? Math.round(totalRevenue.value / totalOrders.value) : 0

    // Build monthly revenue
    const byMonth: Record<string, number> = {}
    orders.forEach((o: any) => {
      const month = (o.createdAt ?? '').slice(0, 7) // YYYY-MM
      if (month) byMonth[month] = (byMonth[month] ?? 0) + Number(o.totalAmount ?? 0)
    })
    const sorted = Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).slice(-6)
    revenueByMonth.value = {
      labels: sorted.map(([m]) => {
        const d = new Date(m + '-01')
        return d.toLocaleDateString('en-GB', { month: 'short' })
      }),
      data: sorted.map(([, v]) => v),
    }
  } catch { /* leave empty */ }
  loading.value = false
})
</script>

<template>
  <div class="view-anim">
    <PageHead title="Analytics" sub="Performance trends across your store">
      <DatePill />
    </PageHead>

    <div v-if="loading" class="empty" style="padding:60px 0">Loading analytics...</div>

    <template v-else>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="dollar" tint="green"  label="Total Revenue"    :value="fmt(totalRevenue, { decimals: 0 })" />
        <StatCard icon="chart"  tint="blue"   label="Total Orders"     :value="String(totalOrders)" />
        <StatCard icon="cart"   tint="violet" label="Avg. Order Value" :value="fmt(avgOrderValue)" />
        <StatCard icon="users"  tint="gold"   label="Revenue (6mo)"    :value="fmt(totalRevenue, { decimals: 0 })" />
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>Revenue by month</h3>
          <div class="seg"><button class="on">Revenue</button><button>Orders</button></div>
        </div>
        <BarChart v-if="revenueByMonth.labels.length" :data="revenueByMonth.data" :labels="revenueByMonth.labels" />
        <div v-else class="empty" style="padding:40px">No revenue data yet</div>
      </div>
    </template>
  </div>
</template>