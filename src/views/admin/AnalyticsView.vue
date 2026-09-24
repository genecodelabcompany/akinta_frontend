<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type RevenueAnalytics } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import DatePill from '@/components/DatePill.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const analytics = ref<RevenueAnalytics>({
  gmv: 0, commission: 0, payouts: 0, refunds: 0, escrowHeld: 0,
  orderCount: 0, avgOrder: 0, byMonth: [],
})

const revenueSources = computed(() => {
  const total = analytics.value.gmv || 1
  const commission = analytics.value.commission || analytics.value.gmv * 0.05
  const escrow = analytics.value.escrowHeld
  const payouts = analytics.value.payouts
  return [
    { l: 'Commission', amt: Math.round(commission), v: Math.round((commission / total) * 100), c: '#16A34A' },
    { l: 'Escrow held', amt: Math.round(escrow), v: Math.round((escrow / total) * 100), c: '#3B82F6' },
    { l: 'Payouts', amt: Math.round(payouts), v: Math.round((payouts / total) * 100), c: '#8B5CF6' },
    { l: 'Other', amt: Math.round(total - commission - escrow - payouts), v: Math.round(((total - commission - escrow - payouts) / total) * 100), c: '#F59E0B' },
  ]
})

const gmvData = computed(() => {
  if (analytics.value.byMonth.length > 0) {
    return analytics.value.byMonth.map(m => Math.round(m.gmv / 1000))
  }
  return [210, 248, 286, 342, 318, 389]
})

const months = computed(() => {
  if (analytics.value.byMonth.length > 0) {
    return analytics.value.byMonth.map(m => m.label)
  }
  return ['Dec','Jan','Feb','Mar','Apr','May']
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    analytics.value = await adminService.getRevenueAnalytics()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load analytics'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading analytics…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load analytics</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Where platform revenue comes from</p>
        <DatePill />
      </div>

      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="dollar" tint="green"  label="GMV"    :value="fmt(analytics.gmv,{decimals:0})" delta="—" :up="true" />
        <StatCard icon="chart"  tint="blue"   label="Commission"  :value="fmt(analytics.commission,{decimals:0})"  delta="—" :up="true" />
        <StatCard icon="crown"  tint="violet" label="Orders"          :value="String(analytics.orderCount)"   delta="—"    :up="true" />
        <StatCard icon="up"     tint="gold"   label="Avg. order" :value="fmt(analytics.avgOrder,{decimals:0})"  delta="—"   :up="true" />
      </div>

      <div class="grid" style="grid-template-columns:1.5fr 1fr;align-items:start">
        <div class="card card-pad">
          <div class="card-head">
            <h3>GMV by month</h3>
            <div class="seg"><button class="on">GMV</button><button>Revenue</button></div>
          </div>
          <BarChart :data="gmvData" :labels="months" />
        </div>

        <div class="card card-pad">
          <div class="card-head">
            <h3>Revenue sources</h3>
            <span class="muted" style="font-size:13px">{{ fmt(analytics.gmv, {decimals:0}) }}</span>
          </div>
          <div v-for="s in revenueSources" :key="s.l" style="padding:10px 0;border-bottom:1px solid var(--border-2)">
            <div class="between" style="margin-bottom:7px">
              <span style="font-weight:600;font-size:13.5px">{{ s.l }}</span>
              <span class="cell-strong">
                {{ fmt(s.amt, {decimals:0}) }}
                <span class="muted" style="font-weight:500">({{ s.v }}%)</span>
              </span>
            </div>
            <div class="bar"><span :style="{width:`${s.v * 2.6}%`,background:s.c}" /></div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
