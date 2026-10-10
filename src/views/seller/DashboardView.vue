<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAddMoneyKey } from '@/composables/useLayout'
import { TINTS } from '@/data'
import { storesService } from '@/services/stores'
import { productsService } from '@/services/products'
import { ordersService } from '@/services/orders'
import { useAuth } from '@/composables/useAuth'
import api from '@/services/api'
import StatCard from '@/components/StatCard.vue'
import AreaChart from '@/components/AreaChart.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import DatePill from '@/components/DatePill.vue'

const router      = useRouter()
const currency    = inject(CurrencyKey)!
const fmt         = computed(() => currency.fmt.value)
const openAddMoney = inject(OpenAddMoneyKey)!
const { session } = useAuth()

const sellerName = computed(() => session.value?.name?.split(' ')[0] ?? 'Seller')

// ─── State ────────────────────────────────────────────────────────────────
const loading     = ref(true)
const storeId     = ref('')
const balance     = ref(0)
const totalSales  = ref(0)
const totalOrders = ref(0)
const pendingOrders = ref(0)
const recentOrders  = ref<any[]>([])
const topProducts   = ref<any[]>([])

// Minimal spark placeholder while real data loads
const blankSpark = [1,1,1,1,1,1,1,1]
const salesSpark = ref<number[]>(blankSpark)

const quickActions = [
  { i: 'plus',     t: 'Add Product',       tint: 'green',  path: '/seller/products'  },
  { i: 'cart',     t: 'View Orders',        tint: 'blue',   path: '/seller/orders'    },
  { i: 'robot',    t: 'AI Description',     tint: 'violet', path: '/seller/ai'        },
  { i: 'whatsapp', t: 'WhatsApp Broadcast', tint: 'teal',   path: '/seller/whatsapp'  },
  { i: 'chartBar', t: 'View Analytics',     tint: 'gold',   path: '/seller/analytics' },
  { i: 'wallet',   t: 'Withdraw Funds',     tint: 'rose',   path: '/seller/wallet'    },
]

// ─── Load data ────────────────────────────────────────────────────────────
onMounted(async () => {
  try {
    const [storeRes, walletRes, ordersRes] = await Promise.allSettled([
      storesService.myStore(),
      api.get('/wallets/me'),
      ordersService.sellerList({ limit: 20 }),
    ])

    // Store
    if (storeRes.status === 'fulfilled' && storeRes.value?.id) {
      storeId.value = storeRes.value.id
      // Load top products
      const prodRes = await productsService.listForStore(storeRes.value.id, { limit: 5 }).catch(() => null)
      const products = Array.isArray(prodRes) ? prodRes : prodRes?.items ?? []
      if (products.length) {
        topProducts.value = products.slice(0, 5).map((p: any) => ({
          id: p.id, name: p.name,
          sold: p.salesCount ?? 0,
          revenue: Number(p.basePrice) * (p.salesCount ?? 0),
          image: p.images?.[0]?.url,
        }))
      }
    }

    // Wallet balance
    if (walletRes.status === 'fulfilled') {
      const wallets: any[] = walletRes.value.data?.data ?? []
      const sellerWallet = wallets.find((w: any) => w.type === 'SELLER')
      balance.value = Number(sellerWallet?.balance ?? 0)
    }

    // Orders
    if (ordersRes.status === 'fulfilled') {
      const raw: any[] = ordersRes.value?.data ?? []
      totalOrders.value = raw.length
      totalSales.value  = raw.reduce((s: number, o: any) => s + Number(o.totalAmount ?? 0), 0)
      pendingOrders.value = raw.filter((o: any) => ['PENDING','PROCESSING','PACKED'].includes(o.status)).length
      recentOrders.value  = raw.slice(0, 5)
      // Build a simple daily sales spark (last 8 entries)
      if (raw.length) {
        const byDay: Record<string, number> = {}
        raw.forEach((o: any) => {
          const d = (o.createdAt ?? '').slice(0, 10)
          if (d) byDay[d] = (byDay[d] ?? 0) + Number(o.totalAmount ?? 0)
        })
        const vals = Object.values(byDay).slice(-8)
        if (vals.length > 1) salesSpark.value = vals as number[]
      }
    }
  } finally {
    loading.value = false
  }
})

const period = ref('This Week')

function statusColor(s: string) {
  const map: Record<string,string> = {
    PENDING:'gold', PROCESSING:'blue', PACKED:'teal',
    SHIPPED:'violet', DELIVERED:'green', COMPLETED:'green',
    CANCELLED:'rose', REFUNDED:'rose', DISPUTED:'rose',
  }
  return map[s] ?? 'slate'
}
function statusLabel(s: string) {
  return s.charAt(0) + s.slice(1).toLowerCase()
}
function fmtDate(d: string) {
  if (!d) return ''
  try { return new Date(d).toLocaleDateString('en-GH', { month:'short', day:'numeric' }) }
  catch { return d.slice(0, 10) }
}
</script>

<template>
  <div class="view-anim">

    <!-- Welcome Header -->
    <div class="sd-welcome">
      <div>
        <p class="sd-welcome-eyebrow">Dashboard overview</p>
        <h2 class="sd-welcome-title">Welcome back, {{ sellerName }} 👋</h2>
        <p class="sd-welcome-sub" v-if="!loading && totalOrders > 0">
          You have <strong style="color:var(--accent)">{{ pendingOrders }}</strong> pending orders to fulfill.
        </p>
        <p class="sd-welcome-sub" v-else-if="!loading">
          Add your first product to start selling on KINTA.
        </p>
        <p class="sd-welcome-sub" v-else>Loading your store data…</p>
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
      <StatCard
        icon="dollar" tint="green" label="Total Sales"
        :value="fmt(totalSales)"
        :spark="salesSpark" spark-color="#16A34A"
      />
      <StatCard
        icon="bag" tint="violet" label="Total Orders"
        :value="String(totalOrders)"
        :spark="blankSpark" spark-color="#8B5CF6"
      />
      <StatCard
        icon="users" tint="blue" label="Products Listed"
        :value="String(topProducts.length)"
        :spark="blankSpark" spark-color="#3B82F6"
      />
      <StatCard
        icon="clock" tint="gold" label="Pending Orders"
        :value="String(pendingOrders)"
        :spark="blankSpark" spark-color="#F59E0B"
      />
      <div class="stat sd-balance-card">
        <div class="stat-top">
          <AppTile icon="wallet" tint="teal" :size="40" :radius="12" />
          <span class="stat-label">Store Balance</span>
        </div>
        <div class="stat-val">{{ fmt(balance) }}</div>
        <div class="center gap8" style="margin-top:6px">
          <button class="btn btn-primary btn-sm" @click="openAddMoney()">
            <AppIcon name="arrowDown" :size="14" /> Withdraw
          </button>
          <button class="btn btn-ghost btn-sm" @click="router.push('/seller/wallet')">History</button>
        </div>
      </div>
    </div>

    <!-- Charts / Recent Orders row -->
    <div class="grid" style="grid-template-columns:1.6fr 1fr;margin-bottom:var(--gap);align-items:start;gap:var(--gap)">

      <!-- Sales chart -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Sales Overview</h3>
          <div class="seg">
            <button v-for="p in ['This Week','Month','Year']" :key="p"
              :class="period===p?'on':''" @click="period=p">{{ p }}</button>
          </div>
        </div>
        <div v-if="salesSpark.every(v=>v===1)" style="text-align:center;padding:40px 0">
          <AppIcon name="chartBar" :size="32" style="color:var(--muted-2);margin-bottom:10px" />
          <p class="muted" style="margin:0;font-size:13px">Sales data will appear here once you receive orders.</p>
        </div>
        <AreaChart v-else :data="salesSpark" :labels="[]" />
      </div>

      <!-- Recent Orders -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Recent Orders</h3>
          <RouterLink to="/seller/orders" class="link">View all</RouterLink>
        </div>

        <div v-if="loading" style="text-align:center;padding:32px 0">
          <AppIcon name="sparkles" :size="20" style="color:var(--muted-2)" />
        </div>

        <div v-else-if="recentOrders.length === 0" style="text-align:center;padding:32px 0">
          <AppIcon name="bag" :size="28" style="color:var(--muted-2);margin-bottom:8px" />
          <p class="muted" style="margin:0;font-size:13px">No orders yet.</p>
        </div>

        <div v-else
          v-for="o in recentOrders"
          :key="o.id"
          class="mini-row"
          @click="router.push('/seller/orders')"
        >
          <AppTile icon="bag" :tint="statusColor(o.status)" />
          <div class="body">
            <div class="t1">#{{ o.orderNumber ?? o.id?.slice(-6) }}</div>
            <div class="t2">{{ fmtDate(o.createdAt) }}</div>
          </div>
          <div style="text-align:right">
            <AppBadge :status="statusLabel(o.status)" />
            <div class="cell-strong" style="margin-top:6px;font-size:13.5px">{{ fmt(Number(o.totalAmount ?? 0)) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <div class="card-head"><h3>Quick Actions</h3></div>
      <div class="qa-grid">
        <button v-for="a in quickActions" :key="a.t" class="qa" @click="router.push(a.path)">
          <span class="qa-ico" :style="{background:TINTS[a.tint][0],color:TINTS[a.tint][1]}">
            <AppIcon :name="a.i" :size="21" />
          </span>
          <span>{{ a.t }}</span>
        </button>
      </div>
    </div>

    <!-- Top Products -->
    <div class="card card-pad">
      <div class="card-head">
        <h3>Top Products</h3>
        <RouterLink to="/seller/products" class="link">View all</RouterLink>
      </div>

      <div v-if="loading" style="text-align:center;padding:32px 0">
        <AppIcon name="sparkles" :size="20" style="color:var(--muted-2)" />
      </div>

      <div v-else-if="topProducts.length === 0" style="text-align:center;padding:40px 0">
        <AppIcon name="layers" :size="32" style="color:var(--muted-2);margin-bottom:10px" />
        <p class="muted" style="margin:0 0 16px;font-size:13px">You haven't added any products yet.</p>
        <button class="btn btn-primary btn-sm" @click="router.push('/seller/products')">
          <AppIcon name="plus" :size="14" /> Add your first product
        </button>
      </div>

      <div v-else
        v-for="p in topProducts" :key="p.id"
        style="display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--border-2)"
      >
        <div style="width:38px;height:38px;border-radius:10px;overflow:hidden;flex:0 0 38px;background:var(--surface-2);display:grid;place-items:center">
          <img v-if="p.image" :src="p.image" style="width:100%;height:100%;object-fit:cover" />
          <AppIcon v-else name="tag" :size="16" style="color:var(--muted-2)" />
        </div>
        <div style="flex:1;min-width:0">
          <div class="between">
            <span style="font-weight:600;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ p.name }}</span>
            <span class="cell-mut">{{ p.sold }} sold</span>
          </div>
          <div class="bar" style="margin-top:7px">
            <span :style="{width: topProducts[0]?.sold ? `${(p.sold / topProducts[0].sold) * 100}%` : '4%'}" />
          </div>
        </div>
        <div class="cell-strong" style="font-size:13.5px;white-space:nowrap">{{ fmt(p.revenue) }}</div>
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
.sd-welcome-sub   { font-size: 14px; color: var(--muted); margin: 0; }
.sd-balance-card  { background: linear-gradient(145deg, #0d4a28, #16A34A) !important; border-color: transparent !important; }
.sd-balance-card .stat-label { color: rgba(255,255,255,.7) !important; }
.sd-balance-card .stat-val   { color: #fff !important; }
</style>
