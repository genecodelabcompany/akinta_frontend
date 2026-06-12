<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import { TINTS } from '@/data'
import { adminService } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import DonutChart from '@/components/DonutChart.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'

const router = useRouter()
const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const openOrder = inject(OpenAdminOrderKey)!

const metrics = ref<any>({ totalSellers: 0, gmv: 0, escrowHeld: 0, totalUsers: 0, totalOrders: 0 })
const rawSellers = ref<any[]>([])
const rawOrders = ref<any[]>([])

const PAID = ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'COMPLETED']
const DELIVERY: Record<string, string> = { PENDING: 'Pending', PAID: 'Processing', PROCESSING: 'Processing', PACKED: 'Processing', SHIPPED: 'Shipped', DELIVERED: 'Delivered', COMPLETED: 'Delivered', CANCELLED: 'Cancelled', REFUNDED: 'Cancelled', DISPUTED: 'Processing' }
const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }
const planTint: Record<string, string> = { PRO: 'green', STARTER: 'blue', FREE: 'slate', STANDARD: 'slate', ENTERPRISE: 'gold' }
function planTintOf(p: string) { return planTint[p] || 'slate' }

const topSellers = computed(() =>
  [...rawSellers.value]
    .map((s) => ({
      name: s.store?.name || s.businessName || `${s.user?.firstName ?? ''} ${s.user?.lastName ?? ''}`.trim(),
      cat: s.businessType || '—',
      plan: s.tier || 'STANDARD',
      orders: s.totalOrders || 0,
      status: s.store ? String(s.store.status).toLowerCase() : 'pending',
      rev: Number(s.totalRevenue || 0),
      tint: tintFor(s.id),
    }))
    .sort((a, b) => b.rev - a.rev)
    .slice(0, 5),
)

const recentOrders = computed(() =>
  rawOrders.value.slice(0, 6).map((o) => ({
    id: o.orderNumber || o.id,
    customer: o.buyer ? `${o.buyer.firstName ?? ''} ${o.buyer.lastName ?? ''}`.trim() || 'Customer' : 'Customer',
    product: o.items?.[0]?.name || '—',
    date: new Date(o.createdAt).toLocaleDateString(),
    amount: Number(o.totalAmount),
    delivery: DELIVERY[o.status] || 'Pending',
    escrow: ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED'].includes(o.status) ? 'held' : o.status === 'COMPLETED' ? 'released' : '—',
    payment: o.payment?.status || 'PAID',
    icon: 'pkg',
    tint: tintFor(o.id),
  })),
)

// GMV per month for the last 6 months (paid orders)
const gmvMonths = computed(() => {
  const labels: string[] = []
  const data: number[] = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    labels.push(d.toLocaleDateString([], { month: 'short' }))
    const sum = rawOrders.value
      .filter((o) => PAID.includes(o.status))
      .filter((o) => { const od = new Date(o.createdAt); return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear() })
      .reduce((s, o) => s + Number(o.totalAmount), 0)
    data.push(sum)
  }
  return { labels, data }
})

// Order status breakdown (replaces the old fake revenue donut)
const statusBreakdown = computed(() => {
  const colors: Record<string, string> = { Pending: '#F59E0B', Processing: '#3B82F6', Shipped: '#8B5CF6', Delivered: '#16A34A', Cancelled: '#EF4444' }
  const counts: Record<string, number> = {}
  for (const o of rawOrders.value) { const k = DELIVERY[o.status] || 'Pending'; counts[k] = (counts[k] || 0) + 1 }
  const total = rawOrders.value.length || 1
  return Object.entries(counts).map(([name, count]) => ({ name, count, pct: Math.round((count / total) * 100), color: colors[name] || '#94A3B8' }))
})

const avgOrder = computed(() => (metrics.value.totalOrders ? metrics.value.gmv / metrics.value.totalOrders : 0))

onMounted(async () => {
  try { metrics.value = await adminService.dashboard() } catch { /* surfaced globally */ }
  try { rawSellers.value = (await adminService.sellers()) || [] } catch { /* */ }
  try { rawOrders.value = (await adminService.orders()) || [] } catch { /* */ }
})
</script>

<template>
  <div class="view-anim">
    <div class="ad-header">
      <div class="ad-header-left">
        <div class="ad-health-pill"><span class="ad-health-dot" /> All systems operational</div>
        <h2 class="ad-header-title">Platform Overview</h2>
        <p class="ad-header-sub">Real-time KINTA platform performance · Last updated just now</p>
      </div>
      <div class="center gap12">
        <div class="ad-live-badge"><span class="ad-live-dot" />LIVE</div>
        <DatePill />
      </div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="bag" tint="green" label="Sellers" :value="String(metrics.totalSellers)" delta="" :up="true" />
      <StatCard icon="dollar" tint="blue" label="GMV" :value="fmt(metrics.gmv, { decimals: 0 })" delta="" :up="true" />
      <StatCard icon="shield" tint="violet" label="Escrow held" :value="fmt(metrics.escrowHeld, { decimals: 0 })" delta="" :up="true" />
      <StatCard icon="users" tint="gold" label="Users" :value="String(metrics.totalUsers)" delta="" :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1.5fr 1fr;margin-bottom:var(--gap);align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Top Performing Sellers</h3>
          <RouterLink to="/admin/sellers" class="link">View all</RouterLink>
        </div>
        <table v-if="topSellers.length" class="tbl">
          <thead><tr><th>Store</th><th>Plan</th><th>Orders</th><th>Status</th><th class="right">Revenue</th></tr></thead>
          <tbody>
            <tr v-for="s in topSellers" :key="s.name" @click="router.push('/admin/sellers')">
              <td>
                <div class="prod-cell">
                  <div :style="{width:'36px',height:'36px',borderRadius:'10px',background:TINTS[s.tint][0],color:TINTS[s.tint][1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'12px',flex:'0 0 36px'}">
                    {{ s.name.split(' ').map((w) => w[0]).slice(0, 2).join('') }}
                  </div>
                  <div><div class="cell-strong">{{ s.name }}</div><div class="cell-mut">{{ s.cat }}</div></div>
                </div>
              </td>
              <td><span class="badge no-dot" :style="{ background: TINTS[planTintOf(s.plan)][0], color: TINTS[planTintOf(s.plan)][1] }">{{ s.plan }}</span></td>
              <td>{{ s.orders.toLocaleString() }}</td>
              <td><AppBadge :status="s.status" /></td>
              <td class="right cell-strong">{{ fmt(s.rev, { decimals: 0 }) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="cell-mut" style="padding:24px 0;text-align:center">No sellers yet</p>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Order status</h3></div>
        <div v-if="statusBreakdown.length" class="center" style="gap:14px;flex-direction:column;align-items:flex-start">
          <DonutChart :data="statusBreakdown" :total="String(rawOrders.length)" label="Orders" />
          <div class="legend" style="width:100%">
            <div v-for="s in statusBreakdown" :key="s.name" class="li">
              <span class="sw" :style="{ background: s.color }" />
              <span class="nm">{{ s.name }}</span>
              <span class="vl">{{ s.count }} ({{ s.pct }}%)</span>
            </div>
          </div>
        </div>
        <p v-else class="cell-mut" style="padding:24px 0;text-align:center">No orders yet</p>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1fr 1.2fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head"><h3>GMV by month</h3></div>
        <BarChart :data="gmvMonths.data" :labels="gmvMonths.labels" />
        <div class="grid" style="grid-template-columns:repeat(2,1fr);margin-top:18px;gap:0;border-top:1px solid var(--border-2);padding-top:14px">
          <div style="text-align:center"><div class="cell-strong" style="font-size:15px">{{ fmt(metrics.gmv, { decimals: 0 }) }}</div><div class="muted" style="font-size:12px;margin-top:2px">Total GMV</div></div>
          <div style="text-align:center"><div class="cell-strong" style="font-size:15px">{{ fmt(avgOrder, { decimals: 0 }) }}</div><div class="muted" style="font-size:12px;margin-top:2px">Avg. order</div></div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>Recent Platform Orders</h3>
          <RouterLink to="/admin/orders" class="link">View all</RouterLink>
        </div>
        <div v-for="o in recentOrders" :key="o.id" class="mini-row" @click="openOrder(o as any)">
          <AppTile :icon="o.icon" :tint="o.tint" />
          <div class="body"><div class="t1">#{{ o.id }}</div><div class="t2">{{ o.customer }} · {{ o.date }}</div></div>
          <div style="text-align:right"><AppBadge :status="o.delivery" /><div class="cell-strong" style="margin-top:6px;font-size:13.5px">{{ fmt(o.amount) }}</div></div>
        </div>
        <p v-if="!recentOrders.length" class="cell-mut" style="padding:24px 0;text-align:center">No orders yet</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ad-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; background: var(--navy); border-radius: var(--r-lg); padding: 24px 28px; margin-bottom: var(--gap); position: relative; overflow: hidden; }
.ad-header::before { content: ''; position: absolute; top: -60px; right: -60px; width: 260px; height: 260px; border-radius: 50%; background: radial-gradient(circle, rgba(22,163,74,.15), transparent 70%); pointer-events: none; }
.ad-health-pill { display: inline-flex; align-items: center; gap: 7px; background: rgba(74,222,128,.12); border: 1px solid rgba(74,222,128,.25); color: #4ade80; font-size: 12px; font-weight: 600; padding: 5px 12px; border-radius: 30px; margin-bottom: 14px; }
.ad-health-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; animation: pulse 2s infinite; }
@keyframes pulse { 0%,100%{opacity:1}50%{opacity:.4} }
.ad-header-title { font-size: 22px; font-weight: 800; color: #fff; margin: 0 0 6px; letter-spacing: -.02em; }
.ad-header-sub { font-size: 13.5px; color: rgba(255,255,255,.45); margin: 0; }
.ad-live-badge { display: inline-flex; align-items: center; gap: 6px; background: rgba(239,68,68,.15); border: 1px solid rgba(239,68,68,.3); color: #f87171; font-size: 11px; font-weight: 800; letter-spacing: .1em; padding: 5px 10px; border-radius: 8px; }
.ad-live-dot { width: 6px; height: 6px; border-radius: 50%; background: #ef4444; animation: pulse 1s infinite; }
</style>
