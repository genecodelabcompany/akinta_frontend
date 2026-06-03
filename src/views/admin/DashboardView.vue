<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import { adminSellers, revenueSources, adminGmv, adminMonths } from '@/data/admin'
import { orders, TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import DonutChart from '@/components/DonutChart.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'
import type { Order } from '@/types'

const router    = useRouter()
const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const openOrder = inject(OpenAdminOrderKey)!

const planTint: Record<string, string> = { Pro: 'green', Starter: 'blue', Free: 'slate' }
</script>

<template>
  <div class="view-anim">

    <!-- Platform Health Header -->
    <div class="ad-header">
      <div class="ad-header-left">
        <div class="ad-health-pill">
          <span class="ad-health-dot" />
          All systems operational
        </div>
        <h2 class="ad-header-title">Platform Overview</h2>
        <p class="ad-header-sub">Real-time KINTA platform performance · Last updated just now</p>
      </div>
      <div class="center gap12">
        <div class="ad-live-badge"><span class="ad-live-dot" />LIVE</div>
        <DatePill />
        <button class="btn btn-primary btn-sm"><AppIcon name="download" :size="14" /> Export report</button>
      </div>
    </div>

    <!-- Platform KPIs -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="bag"    tint="green"  label="Active sellers"   value="12,340"            delta="14%"  :up="true"  :spark="[4,5,4.5,6,5.5,7,6.5,8]"   spark-color="#16A34A" />
      <StatCard icon="dollar" tint="blue"   label="GMV (7d)"         :value="fmt(389420,{decimals:0})" delta="19%"  :up="true"  :spark="[3,4,3.5,5,4.8,6,5.8,7.2]" spark-color="#3B82F6" />
      <StatCard icon="chart"  tint="violet" label="Platform revenue" :value="fmt(35160,{decimals:0})"  delta="14%"  :up="true"  :spark="[2,3,2.8,4,3.5,5,4.5,6]"   spark-color="#8B5CF6" />
      <StatCard icon="users"  tint="gold"   label="Active users"     value="284,000"           delta="22%"  :up="true"  :spark="[5,6,5.5,7,6.5,8,7.5,9]"   spark-color="#F59E0B" />
    </div>

    <!-- Mid row -->
    <div class="grid" style="grid-template-columns:1.5fr 1fr;margin-bottom:var(--gap);align-items:start">
      <!-- Top sellers -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Top Performing Sellers</h3>
          <RouterLink to="/admin/sellers" class="link">View all</RouterLink>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Store</th><th>Plan</th><th>Orders</th><th>Status</th><th class="right">Revenue</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in adminSellers.slice(0,5)" :key="s.name" @click="router.push('/admin/sellers')">
              <td>
                <div class="prod-cell">
                  <div :style="{width:'36px',height:'36px',borderRadius:'10px',background:TINTS[s.tint][0],color:TINTS[s.tint][1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'12px',flex:'0 0 36px'}">
                    {{ s.name.split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
                  </div>
                  <div>
                    <div class="cell-strong">{{ s.name }}</div>
                    <div class="cell-mut">{{ s.cat }}</div>
                  </div>
                </div>
              </td>
              <td>
                <span class="badge no-dot" :style="{background:TINTS[planTint[s.plan]][0],color:TINTS[planTint[s.plan]][1]}">{{ s.plan }}</span>
              </td>
              <td>{{ s.orders.toLocaleString() }}</td>
              <td><AppBadge :status="s.status" /></td>
              <td class="right cell-strong">{{ fmt(s.rev, {decimals:0}) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Revenue donut -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Revenue breakdown</h3>
          <span class="muted" style="font-size:13px">{{ fmt(179490, {decimals:0}) }}</span>
        </div>
        <div class="center" style="gap:14px;flex-direction:column;align-items:flex-start">
          <DonutChart :data="revenueSources.map(s=>({name:s.l,pct:s.v,count:s.v,color:s.c}))" total="100%" label="Platform" />
          <div class="legend" style="width:100%">
            <div v-for="s in revenueSources" :key="s.l" class="li">
              <span class="sw" :style="{background:s.c}" />
              <span class="nm">{{ s.l }}</span>
              <span class="vl">{{ s.v }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom row -->
    <div class="grid" style="grid-template-columns:1fr 1.2fr;align-items:start">
      <!-- GMV chart -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>GMV by month</h3>
          <div class="seg"><button class="on">GMV</button><button>Revenue</button></div>
        </div>
        <BarChart :data="adminGmv" :labels="adminMonths" />
        <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-top:18px;gap:0;border-top:1px solid var(--border-2);padding-top:14px">
          <div v-for="[l,v] in [['Total GMV',fmt(1793000,{decimals:0})],['Avg. order',fmt(264)],['Growth','22.4%']]" :key="l as string" style="text-align:center">
            <div class="cell-strong" style="font-size:15px">{{ v }}</div>
            <div class="muted" style="font-size:12px;margin-top:2px">{{ l }}</div>
          </div>
        </div>
      </div>

      <!-- Recent orders across platform -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Recent Platform Orders</h3>
          <RouterLink to="/admin/orders" class="link">View all</RouterLink>
        </div>
        <div
          v-for="o in orders.slice(0,6)"
          :key="o.id"
          class="mini-row"
          @click="openOrder(o as Order)"
        >
          <AppTile :icon="o.icon" :tint="o.tint" />
          <div class="body">
            <div class="t1">#{{ o.id }}</div>
            <div class="t2">{{ o.customer }} · {{ o.date }}</div>
          </div>
          <div style="text-align:right">
            <AppBadge :status="o.delivery" />
            <div class="cell-strong" style="margin-top:6px;font-size:13.5px">{{ fmt(o.amount) }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ad-header {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 20px;
  background: var(--navy); border-radius: var(--r-lg); padding: 24px 28px;
  margin-bottom: var(--gap); position: relative; overflow: hidden;
}
.ad-header::before {
  content: ''; position: absolute; top: -60px; right: -60px; width: 260px; height: 260px;
  border-radius: 50%; background: radial-gradient(circle, rgba(22,163,74,.15), transparent 70%);
  pointer-events: none;
}
.ad-health-pill {
  display: inline-flex; align-items: center; gap: 7px; background: rgba(74,222,128,.12);
  border: 1px solid rgba(74,222,128,.25); color: #4ade80; font-size: 12px; font-weight: 600;
  padding: 5px 12px; border-radius: 30px; margin-bottom: 14px;
}
.ad-health-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; animation: pulse 2s infinite; }
@keyframes pulse { 0%,100%{opacity:1}50%{opacity:.4} }
.ad-header-title { font-size: 22px; font-weight: 800; color: #fff; margin: 0 0 6px; letter-spacing: -.02em; }
.ad-header-sub { font-size: 13.5px; color: rgba(255,255,255,.45); margin: 0; }
.ad-live-badge {
  display: inline-flex; align-items: center; gap: 6px;
  background: rgba(239,68,68,.15); border: 1px solid rgba(239,68,68,.3);
  color: #f87171; font-size: 11px; font-weight: 800; letter-spacing: .1em;
  padding: 5px 10px; border-radius: 8px;
}
.ad-live-dot { width: 6px; height: 6px; border-radius: 50%; background: #ef4444; animation: pulse 1s infinite; }
</style>
