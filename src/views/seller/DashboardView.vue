<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey, OpenAddMoneyKey } from '@/composables/useLayout'
import { salesSeries, salesDays, orderStatus, orders, topProducts, aiInsights, TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AreaChart from '@/components/AreaChart.vue'
import DonutChart from '@/components/DonutChart.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'
import type { Order } from '@/types'

const router = useRouter()
const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const openOrder = inject(OpenOrderKey)!
const openAddMoney = inject(OpenAddMoneyKey)!

const period = ref('This Week')

const quickActions = [
  { i: 'plus',     t: 'Add Product',       tint: 'green',  path: '/seller/products'  },
  { i: 'cart',     t: 'Create Order',       tint: 'blue',   path: '/seller/orders'    },
  { i: 'robot',    t: 'AI Description',     tint: 'violet', path: '/seller/ai'        },
  { i: 'whatsapp', t: 'WhatsApp Broadcast', tint: 'teal',   path: '/seller/whatsapp'  },
  { i: 'chartBar', t: 'View Analytics',     tint: 'gold',   path: '/seller/analytics' },
  { i: 'wallet',   t: 'Withdraw Funds',     tint: 'rose',   path: '/seller/wallet'    },
]

const storeMetrics = [
  { l: 'Store Rating', v: '4.7/5', d: '0.3 from last week', up: true, icon: 'star', tint: 'gold' },
  { l: 'Response Rate (WhatsApp)', v: '98%', d: '5% from last week', up: true, icon: 'whatsapp', tint: 'teal' },
  { l: 'Order Fulfillment', v: '96%', d: '3% from last week', up: true, icon: 'truck', tint: 'blue' },
  { l: 'Return Rate', v: '1.4%', d: '0.2% from last week', up: false, icon: 'pkg', tint: 'rose' },
]
</script>

<template>
  <div class="view-anim">

    <!-- Welcome Header -->
    <div class="sd-welcome">
      <div>
        <p class="sd-welcome-eyebrow">Dashboard overview</p>
        <h2 class="sd-welcome-title">Good morning, Kwame 👋</h2>
        <p class="sd-welcome-sub">Your store is performing well. Sales up <strong style="color:var(--accent)">18.6%</strong> from last week.</p>
      </div>
      <div class="center gap12">
        <DatePill />
        <button class="btn btn-primary" @click="router.push('/seller/products')">
          <AppIcon name="plus" :size="15" /> Add Product
        </button>
      </div>
    </div>

    <!-- KPI row -->
    <div class="grid" style="grid-template-columns:repeat(5,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar"  tint="green"  label="Total Sales"     :value="fmt(24560)"   delta="18.6%" :up="true"  :spark="[3,4,3.5,5,4.6,6,5.5,7]" spark-color="#16A34A" />
      <StatCard icon="bag"     tint="violet" label="Total Orders"    value="156"            delta="21.4%" :up="true"  :spark="[4,3,5,4,6,5,7,6]"       spark-color="#8B5CF6" />
      <StatCard icon="users"   tint="blue"   label="Total Customers" value="412"            delta="16.3%" :up="true"  :spark="[3,4,4.5,4,5,5.5,6,6.4]" spark-color="#3B82F6" />
      <StatCard icon="clock"   tint="gold"   label="Pending Orders"  value="24"             delta="8.7%"  :up="false" :spark="[6,5,5.5,4,4.5,4,3.6,3.4]" spark-color="#F59E0B" />
      <div class="stat sd-balance-card">
        <div class="stat-top">
          <AppTile icon="wallet" tint="teal" :size="40" :radius="12" />
          <span class="stat-label">Store Balance</span>
        </div>
        <div class="stat-val">{{ fmt(5320) }}</div>
        <div class="center gap8" style="margin-top:6px">
          <button class="btn btn-primary btn-sm" @click="openAddMoney()">
            <AppIcon name="arrowDown" :size="14" /> Withdraw
          </button>
          <button class="btn btn-ghost btn-sm" @click="router.push('/seller/wallet')">
            History
          </button>
        </div>
      </div>
    </div>

    <!-- Charts row -->
    <div class="grid" style="grid-template-columns:1.55fr 1fr 1fr;margin-bottom:var(--gap);align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Sales Overview</h3>
          <div class="seg">
            <button v-for="p in ['This Week','Month','Year']" :key="p" :class="period===p?'on':''" @click="period=p">{{ p }}</button>
          </div>
        </div>
        <AreaChart :data="salesSeries" :labels="salesDays" />
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Order Status</h3></div>
        <div class="center" style="gap:18px">
          <DonutChart :data="orderStatus" total="156" label="Total" />
          <div class="legend" style="flex:1">
            <div v-for="o in orderStatus" :key="o.name" class="li">
              <span class="sw" :style="{background:o.color}" />
              <span class="nm">{{ o.name }}</span>
              <span class="vl">{{ o.count }} ({{ o.pct }}%)</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>Recent Orders</h3>
          <RouterLink to="/seller/orders" class="link">View all</RouterLink>
        </div>
        <div
          v-for="o in orders.slice(0,5)"
          :key="o.id"
          class="mini-row"
          @click="openOrder(o as Order)"
        >
          <AppTile :icon="o.icon" :tint="o.tint" />
          <div class="body">
            <div class="t1">#{{ o.id }}</div>
            <div class="t2">{{ o.date }} · {{ o.time }}</div>
          </div>
          <div style="text-align:right">
            <AppBadge :status="o.delivery" />
            <div class="cell-strong" style="margin-top:6px;font-size:13.5px">{{ fmt(o.amount) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <div class="card-head"><h3>Quick Actions</h3></div>
      <div class="qa-grid">
        <button
          v-for="a in quickActions" :key="a.t"
          class="qa"
          @click="router.push(a.path)"
        >
          <span class="qa-ico" :style="{background:TINTS[a.tint][0],color:TINTS[a.tint][1]}">
            <AppIcon :name="a.i" :size="21" />
          </span>
          <span>{{ a.t }}</span>
        </button>
      </div>
    </div>

    <!-- Bottom row -->
    <div class="grid" style="grid-template-columns:1.2fr 1fr 1fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Top Products</h3>
          <RouterLink to="/seller/products" class="link">View all</RouterLink>
        </div>
        <div
          v-for="p in topProducts"
          :key="p.name"
          style="display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--border-2)"
        >
          <AppTile :icon="p.icon" :tint="p.tint" :size="38" />
          <div style="flex:1;min-width:0">
            <div class="between">
              <span style="font-weight:600;font-size:13.5px">{{ p.name }}</span>
              <span class="cell-mut">{{ p.sold }} sold</span>
            </div>
            <div class="bar" style="margin-top:7px">
              <span :style="{width:`${(p.sold/p.max)*100}%`}" />
            </div>
          </div>
          <div class="cell-strong" style="font-size:13.5px;white-space:nowrap">{{ fmt(p.revenue) }}</div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>AI Insights</h3>
          <RouterLink to="/seller/ai" class="link">View all</RouterLink>
        </div>
        <div v-for="(a,i) in aiInsights" :key="i" class="insight">
          <span class="ico" :style="{background:TINTS[a.tint][0],color:TINTS[a.tint][1]}">
            <AppIcon :name="a.icon" :size="19" />
          </span>
          <div>
            <div class="t1">{{ a.t1 }}</div>
            <div class="t2">{{ a.t2 }}</div>
          </div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Store Performance</h3></div>
        <div v-for="m in storeMetrics" :key="m.l" class="insight">
          <span class="ico" :style="{background:TINTS[m.tint][0],color:TINTS[m.tint][1]}">
            <AppIcon :name="m.icon" :size="19" />
          </span>
          <div style="flex:1">
            <div class="between">
              <span class="t1">{{ m.l }}</span>
              <span style="font-weight:800;font-family:var(--font-head)">{{ m.v }}</span>
            </div>
            <div :class="m.up ? 'trend-up' : 'trend-down'" style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:4px;margin-top:3px;justify-content:flex-end">
              <AppIcon :name="m.up ? 'up' : 'down'" :size="13" />{{ m.d }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sd-welcome {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 20px;
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
  padding: 22px 26px; margin-bottom: var(--gap); box-shadow: var(--shadow-sm);
}
.sd-welcome-eyebrow {
  font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em;
  color: var(--accent); margin: 0 0 6px;
}
.sd-welcome-title { font-size: 22px; font-weight: 800; margin: 0 0 6px; color: var(--ink); }
.sd-welcome-sub { font-size: 14px; color: var(--muted); margin: 0; }
.sd-balance-card { background: linear-gradient(145deg, #0d4a28, #16A34A) !important; border-color: transparent !important; }
.sd-balance-card .stat-label { color: rgba(255,255,255,.7) !important; }
.sd-balance-card .stat-val { color: #fff !important; }
</style>
