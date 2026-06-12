<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey } from '@/composables/useLayout'
import { useAuth } from '@/composables/useAuth'
import { useStore } from '@/composables/useStore'
import { ordersService } from '@/services/orders'
import { productsService } from '@/services/products'
import { walletService } from '@/services/wallet'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import { TINTS } from '@/data'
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
const { session } = useAuth()
const { store, loadStore } = useStore()

const period = ref('This Week')
const ordersRaw = ref<any[]>([])
const productsRaw = ref<any[]>([])
const wallets = ref<any[]>([])

const firstName = computed(() => (session.value?.name || 'there').split(' ')[0])
const sellerWallet = computed(() => wallets.value.find((w) => w.type === 'SELLER' && w.currency === 'GHS') || wallets.value.find((w) => w.type === 'SELLER'))
const balance = computed(() => Number(sellerWallet.value?.balance || 0))

const PAID_STATES = ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'COMPLETED']
const totalSales = computed(() => ordersRaw.value.filter((o) => PAID_STATES.includes(o.status)).reduce((s, o) => s + Number(o.totalAmount), 0))
const totalOrders = computed(() => ordersRaw.value.length)
const pendingOrders = computed(() => ordersRaw.value.filter((o) => o.status === 'PENDING').length)
const customerCount = computed(() => new Set(ordersRaw.value.map((o) => o.buyerId)).size)

const DELIVERY: Record<string, string> = { PENDING: 'Pending', PAID: 'Processing', PROCESSING: 'Processing', PACKED: 'Processing', SHIPPED: 'Shipped', DELIVERED: 'Delivered', COMPLETED: 'Delivered', CANCELLED: 'Cancelled', REFUNDED: 'Cancelled', DISPUTED: 'Processing' }
const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

const recentOrders = computed(() =>
  ordersRaw.value.slice(0, 5).map((o) => ({
    id: o.orderNumber || o.id,
    date: new Date(o.createdAt).toLocaleDateString(),
    time: new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    icon: 'pkg',
    tint: tintFor(o.id),
    amount: Number(o.totalAmount),
    delivery: DELIVERY[o.status] || 'Pending',
    customer: o.buyer ? `${o.buyer.firstName ?? ''}`.trim() : 'Customer',
    product: o.items?.[0]?.name || '—',
  })),
)

const topProducts = computed(() => {
  const sorted = [...productsRaw.value].sort((a, b) => (b.totalSold || 0) - (a.totalSold || 0)).slice(0, 5)
  const max = Math.max(1, ...sorted.map((p) => p.totalSold || 0))
  return sorted.map((p) => ({ name: p.name, icon: 'pkg', tint: tintFor(p.id), sold: p.totalSold || 0, max, revenue: Number(p.basePrice) * (p.totalSold || 0) }))
})

// Sales series for the last 7 days
const salesDays = computed(() => {
  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    days.push(d.toLocaleDateString([], { weekday: 'short' }))
  }
  return days
})
const salesSeries = computed(() => {
  const buckets = new Array(7).fill(0)
  const now = new Date(); now.setHours(0, 0, 0, 0)
  for (const o of ordersRaw.value) {
    if (!PAID_STATES.includes(o.status)) continue
    const d = new Date(o.createdAt); d.setHours(0, 0, 0, 0)
    const diff = Math.round((now.getTime() - d.getTime()) / 86400000)
    if (diff >= 0 && diff < 7) buckets[6 - diff] += Number(o.totalAmount)
  }
  return buckets
})

const orderStatus = computed(() => {
  const colors: Record<string, string> = { Pending: '#F59E0B', Processing: '#3B82F6', Shipped: '#8B5CF6', Delivered: '#16A34A', Cancelled: '#EF4444' }
  const counts: Record<string, number> = {}
  for (const o of ordersRaw.value) { const k = DELIVERY[o.status] || 'Pending'; counts[k] = (counts[k] || 0) + 1 }
  const total = totalOrders.value || 1
  return Object.entries(counts).map(([name, count]) => ({ name, count, pct: Math.round((count / total) * 100), color: colors[name] || '#94A3B8' }))
})

const quickActions = [
  { i: 'plus', t: 'Add Product', tint: 'green', path: '/seller/products' },
  { i: 'cart', t: 'Orders', tint: 'blue', path: '/seller/orders' },
  { i: 'robot', t: 'AI Tools', tint: 'violet', path: '/seller/ai' },
  { i: 'whatsapp', t: 'WhatsApp', tint: 'teal', path: '/seller/whatsapp' },
  { i: 'chartBar', t: 'Analytics', tint: 'gold', path: '/seller/analytics' },
  { i: 'wallet', t: 'Wallet', tint: 'rose', path: '/seller/wallet' },
]

async function load() {
  try {
    const s = await loadStore()
    const [orders, walletsRes] = await Promise.all([
      ordersService.merchantOrders().catch(() => []),
      walletService.getMyWallets().catch(() => []),
    ])
    ordersRaw.value = orders || []
    wallets.value = walletsRes || []
    if (s) {
      const prods = await productsService.listForStore(s.id).catch(() => [])
      productsRaw.value = Array.isArray(prods) ? prods : (prods as any)?.items || []
    }
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="sd-welcome">
      <div>
        <p class="sd-welcome-eyebrow">Dashboard overview</p>
        <h2 class="sd-welcome-title">Welcome back, {{ firstName }} 👋</h2>
        <p class="sd-welcome-sub">{{ store ? store.name : 'Set up your store to start selling.' }}</p>
      </div>
      <div class="center gap12">
        <DatePill />
        <button class="btn btn-primary" @click="router.push('/seller/products')"><AppIcon name="plus" :size="15" /> Add Product</button>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(5,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar" tint="green" label="Total Sales" :value="fmt(totalSales)" delta="" :up="true" />
      <StatCard icon="bag" tint="violet" label="Total Orders" :value="String(totalOrders)" delta="" :up="true" />
      <StatCard icon="users" tint="blue" label="Customers" :value="String(customerCount)" delta="" :up="true" />
      <StatCard icon="clock" tint="gold" label="Pending Orders" :value="String(pendingOrders)" delta="" :up="false" />
      <div class="stat sd-balance-card">
        <div class="stat-top">
          <AppTile icon="wallet" tint="teal" :size="40" :radius="12" />
          <span class="stat-label">Store Balance</span>
        </div>
        <div class="stat-val">{{ fmt(balance) }}</div>
        <div class="center gap8" style="margin-top:6px">
          <button class="btn btn-primary btn-sm" @click="router.push('/seller/wallet')"><AppIcon name="arrowDown" :size="14" /> Withdraw</button>
          <button class="btn btn-ghost btn-sm" @click="router.push('/seller/wallet')">History</button>
        </div>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1.55fr 1fr 1fr;margin-bottom:var(--gap);align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Sales Overview</h3>
          <div class="seg"><button v-for="p in ['This Week']" :key="p" :class="period === p ? 'on' : ''" @click="period = p">{{ p }}</button></div>
        </div>
        <AreaChart :data="salesSeries" :labels="salesDays" />
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Order Status</h3></div>
        <div v-if="orderStatus.length" class="center" style="gap:18px">
          <DonutChart :data="orderStatus" :total="String(totalOrders)" label="Total" />
          <div class="legend" style="flex:1">
            <div v-for="o in orderStatus" :key="o.name" class="li">
              <span class="sw" :style="{ background: o.color }" />
              <span class="nm">{{ o.name }}</span>
              <span class="vl">{{ o.count }} ({{ o.pct }}%)</span>
            </div>
          </div>
        </div>
        <p v-else class="cell-mut" style="padding:24px 0;text-align:center">No orders yet</p>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Recent Orders</h3><RouterLink to="/seller/orders" class="link">View all</RouterLink></div>
        <div v-for="o in recentOrders" :key="o.id" class="mini-row" @click="openOrder(o as unknown as Order)">
          <AppTile :icon="o.icon" :tint="o.tint" />
          <div class="body"><div class="t1">#{{ o.id }}</div><div class="t2">{{ o.date }} · {{ o.time }}</div></div>
          <div style="text-align:right"><AppBadge :status="o.delivery" /><div class="cell-strong" style="margin-top:6px;font-size:13.5px">{{ fmt(o.amount) }}</div></div>
        </div>
        <p v-if="!recentOrders.length" class="cell-mut" style="padding:16px 0;text-align:center">No orders yet</p>
      </div>
    </div>

    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <div class="card-head"><h3>Quick Actions</h3></div>
      <div class="qa-grid">
        <button v-for="a in quickActions" :key="a.t" class="qa" @click="router.push(a.path)">
          <span class="qa-ico" :style="{ background: TINTS[a.tint][0], color: TINTS[a.tint][1] }"><AppIcon :name="a.i" :size="21" /></span>
          <span>{{ a.t }}</span>
        </button>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head"><h3>Top Products</h3><RouterLink to="/seller/products" class="link">View all</RouterLink></div>
      <div v-for="p in topProducts" :key="p.name" style="display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--border-2)">
        <AppTile :icon="p.icon" :tint="p.tint" :size="38" />
        <div style="flex:1;min-width:0">
          <div class="between"><span style="font-weight:600;font-size:13.5px">{{ p.name }}</span><span class="cell-mut">{{ p.sold }} sold</span></div>
          <div class="bar" style="margin-top:7px"><span :style="{ width: `${(p.sold / p.max) * 100}%` }" /></div>
        </div>
        <div class="cell-strong" style="font-size:13.5px;white-space:nowrap">{{ fmt(p.revenue) }}</div>
      </div>
      <p v-if="!topProducts.length" class="cell-mut" style="padding:16px 0;text-align:center">No products yet</p>
    </div>
  </div>
</template>

<style scoped>
.sd-welcome { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 22px 26px; margin-bottom: var(--gap); box-shadow: var(--shadow-sm); }
.sd-welcome-eyebrow { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--accent); margin: 0 0 6px; }
.sd-welcome-title { font-size: 22px; font-weight: 800; margin: 0 0 6px; color: var(--ink); }
.sd-welcome-sub { font-size: 14px; color: var(--muted); margin: 0; }
.sd-balance-card { background: linear-gradient(145deg, #0d4a28, #16A34A) !important; border-color: transparent !important; }
.sd-balance-card .stat-label { color: rgba(255,255,255,.7) !important; }
.sd-balance-card .stat-val { color: #fff !important; }
</style>
