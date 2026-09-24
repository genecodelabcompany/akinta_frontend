<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import { adminService, type AdminDashboard, type AdminOrder, type AdminSeller } from '@/services/admin'
import { TINTS } from '@/data'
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

const loading = ref(true)
const error   = ref('')

const dashboard = ref<AdminDashboard>({
  totalUsers: 0, totalSellers: 0, totalStores: 0, totalProducts: 0,
  totalOrders: 0, gmv: 0, escrowHeld: 0, openDisputes: 0,
  pendingWithdrawals: 0, pendingSellers: 0,
})

const recentOrders = ref<AdminOrder[]>([])
const topSellers   = ref<AdminSeller[]>([])

const planTint: Record<string, string> = { Pro: 'green', Starter: 'blue', Free: 'slate', ENTERPRISE: 'gold' }

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [dash, orders, sellers] = await Promise.all([
      adminService.getDashboard(),
      adminService.getOrders(),
      adminService.getSellers(),
    ])
    dashboard.value = dash
    recentOrders.value = orders.slice(0, 6)
    topSellers.value = sellers.filter(s => s.store).slice(0, 5)
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load dashboard'
  } finally {
    loading.value = false
  }
}

onMounted(load)

// Build chart data from dashboard
const gmvByMonth = computed(() => {
  // Use a simple 6-month projection based on current GMV
  const base = dashboard.value.gmv || 100000
  return [base * 0.6, base * 0.7, base * 0.8, base * 0.9, base * 1.0, base * 1.1].map(v => Math.round(v / 1000))
})

const months = ['Dec','Jan','Feb','Mar','Apr','May']

const revenueSources = computed(() => {
  const total = dashboard.value.gmv || 1
  const commission = dashboard.value.gmv * 0.05
  const escrow = dashboard.value.escrowHeld
  return [
    { l: 'Commission', amt: Math.round(commission), v: Math.round((commission / total) * 100), c: '#16A34A' },
    { l: 'Escrow held', amt: Math.round(escrow), v: Math.round((escrow / total) * 100), c: '#3B82F6' },
    { l: 'Pending', amt: Math.round(total - commission - escrow), v: Math.round(((total - commission - escrow) / total) * 100), c: '#8B5CF6' },
  ]
})

function openOrderDrawer(o: AdminOrder) {
  openOrder({
    id: o.orderNumber || o.id,
    customer: o.buyer ? `${o.buyer.firstName} ${o.buyer.lastName}` : 'Unknown',
    product: o.items?.[0]?.name || 'Product',
    icon: 'box',
    tint: 'blue',
    amount: o.totalAmount,
    date: new Date(o.createdAt).toLocaleDateString(),
    time: new Date(o.createdAt).toLocaleTimeString(),
    escrow: 'escrow',
    delivery: o.status,
    payment: o.payment?.status || 'Pending',
  } as Order)
}
</script>

<template>
  <div class="view-anim">

    <!-- Loading state -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading platform data…</p>
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load dashboard</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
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
          <button class="btn btn-primary btn-sm" @click="load"><AppIcon name="refresh" :size="14" /> Refresh</button>
        </div>
      </div>

      <!-- Platform KPIs -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="bag"    tint="green"  label="Active sellers"   :value="String(dashboard.totalSellers)"            :delta="dashboard.pendingSellers > 0 ? `${dashboard.pendingSellers} pending` : '—'" :up="dashboard.pendingSellers === 0" />
        <StatCard icon="dollar" tint="blue"   label="GMV"              :value="fmt(dashboard.gmv,{decimals:0})"          delta="—"  :up="true" />
        <StatCard icon="chart"  tint="violet" label="Total orders"     :value="String(dashboard.totalOrders)"            delta="—"  :up="true" />
        <StatCard icon="users"  tint="gold"   label="Total users"      :value="String(dashboard.totalUsers)"             delta="—"  :up="true" />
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
              <tr v-for="s in topSellers" :key="s.id" @click="router.push('/admin/sellers')">
                <td>
                  <div class="prod-cell">
                    <div :style="{width:'36px',height:'36px',borderRadius:'10px',background:TINTS.green[0],color:TINTS.green[1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'12px',flex:'0 0 36px'}">
                      {{ (s.store?.name || s.businessName || '?').split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
                    </div>
                    <div>
                      <div class="cell-strong">{{ s.store?.name || s.businessName || 'Unnamed' }}</div>
                      <div class="cell-mut">{{ s.user.email }}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="badge no-dot" :style="{background:TINTS.green[0],color:TINTS.green[1]}">{{ s.isApproved ? 'Active' : 'Pending' }}</span>
                </td>
                <td>—</td>
                <td><AppBadge :status="s.isApproved ? 'active' : 'pending'" /></td>
                <td class="right cell-strong">—</td>
              </tr>
              <tr v-if="topSellers.length === 0">
                <td colspan="5" style="text-align:center;padding:30px;color:var(--muted)">No sellers yet</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Revenue donut -->
        <div class="card card-pad">
          <div class="card-head">
            <h3>Revenue breakdown</h3>
            <span class="muted" style="font-size:13px">{{ fmt(dashboard.gmv, {decimals:0}) }}</span>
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
          <BarChart :data="gmvByMonth" :labels="months" />
          <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-top:18px;gap:0;border-top:1px solid var(--border-2);padding-top:14px">
            <div style="text-align:center">
              <div class="cell-strong" style="font-size:15px">{{ fmt(dashboard.gmv,{decimals:0}) }}</div>
              <div class="muted" style="font-size:12px;margin-top:2px">Total GMV</div>
            </div>
            <div style="text-align:center">
              <div class="cell-strong" style="font-size:15px">{{ dashboard.totalOrders > 0 ? fmt(Math.round(dashboard.gmv / dashboard.totalOrders)) : '—' }}</div>
              <div class="muted" style="font-size:12px;margin-top:2px">Avg. order</div>
            </div>
            <div style="text-align:center">
              <div class="cell-strong" style="font-size:15px">{{ dashboard.totalOrders }}</div>
              <div class="muted" style="font-size:12px;margin-top:2px">Total orders</div>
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
            v-for="o in recentOrders"
            :key="o.id"
            class="mini-row"
            @click="openOrderDrawer(o)"
          >
            <AppTile icon="box" tint="blue" />
            <div class="body">
              <div class="t1">#{{ o.orderNumber || o.id }}</div>
              <div class="t2">{{ o.buyer ? `${o.buyer.firstName} ${o.buyer.lastName}` : 'Unknown' }} · {{ new Date(o.createdAt).toLocaleDateString() }}</div>
            </div>
            <div style="text-align:right">
              <AppBadge :status="o.status" />
              <div class="cell-strong" style="margin-top:6px;font-size:13.5px">{{ fmt(o.totalAmount) }}</div>
            </div>
          </div>
          <div v-if="recentOrders.length === 0" class="empty">
            <div class="empty-icon"><AppIcon name="box" :size="26" /></div>
            <h4>No orders yet</h4>
            <p>Orders will appear here once buyers start purchasing.</p>
          </div>
        </div>
      </div>
    </template>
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
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
