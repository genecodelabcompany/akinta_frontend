<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data'
import { ordersService } from '@/services/orders'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const tab = ref('Active')
const searchQ = ref('')
const raw = ref<any[]>([])
const loading = ref(false)
const trackSteps = [
  { label: 'Placed', icon: 'receipt' },
  { label: 'Confirmed', icon: 'check' },
  { label: 'Picked up', icon: 'bag' },
  { label: 'In transit', icon: 'truck' },
  { label: 'Delivered', icon: 'home' },
]

const STAGE: Record<string, number> = { PENDING: 0, PAID: 1, PROCESSING: 1, PACKED: 2, SHIPPED: 3, DELIVERED: 5, COMPLETED: 5, CANCELLED: 0, REFUNDED: 0, DISPUTED: 1 }
const BADGE: Record<string, string> = { PENDING: 'Pending', PAID: 'Processing', PROCESSING: 'Processing', PACKED: 'Processing', SHIPPED: 'Shipped', DELIVERED: 'Delivered', COMPLETED: 'Delivered', CANCELLED: 'Cancelled', REFUNDED: 'Cancelled', DISPUTED: 'Disputed' }
const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

const mapped = computed(() =>
  raw.value.map((o) => {
    const first = o.items?.[0]
    const extra = (o.items?.length || 0) - 1
    return {
      id: o.orderNumber || o.id,
      item: first ? `${first.name}${extra > 0 ? ` +${extra}` : ''}` : 'Order',
      store: o.store?.name || 'KINTA store',
      date: new Date(o.createdAt).toLocaleDateString(),
      tint: tintFor(o.id),
      icon: 'pkg',
      badge: BADGE[o.status] || 'Pending',
      amount: Number(o.totalAmount),
      stage: STAGE[o.status] ?? 0,
      _status: o.status,
    }
  }),
)

const filtered = computed(() => {
  let list = mapped.value
  if (tab.value === 'Active') list = list.filter((o) => !['DELIVERED', 'COMPLETED', 'CANCELLED', 'REFUNDED'].includes(o._status))
  else if (tab.value === 'Completed') list = list.filter((o) => ['DELIVERED', 'COMPLETED'].includes(o._status))
  else if (tab.value === 'Cancelled') list = list.filter((o) => ['CANCELLED', 'REFUNDED'].includes(o._status))
  if (searchQ.value) {
    const q = searchQ.value.toLowerCase()
    list = list.filter((o) => o.item.toLowerCase().includes(q) || o.id.toLowerCase().includes(q))
  }
  return list
})

onMounted(async () => {
  loading.value = true
  try {
    raw.value = (await ordersService.myOrders()) || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="view-anim">

    <!-- Toolbar -->
    <div class="bo-toolbar">
      <div class="seg">
        <button
          v-for="t in ['Active','Completed','Cancelled']"
          :key="t"
          :class="tab === t ? 'on' : ''"
          @click="tab = t"
        >{{ t }}</button>
      </div>
      <div class="search" style="min-width:260px">
        <AppIcon name="search" :size="16" />
        <input v-model="searchQ" placeholder="Search orders, #IDs…" />
      </div>
    </div>

    <!-- Order cards -->
    <div class="col" style="gap:var(--gap)">
      <div v-for="o in filtered" :key="o.id" class="bo-card">

        <!-- Card header (tinted) -->
        <div
          class="bo-card-header"
          :style="{ background: `linear-gradient(135deg, ${TINTS[o.tint]?.[0] ?? '#f1f5f9'} 0%, ${TINTS[o.tint]?.[0] ?? '#e2e8f0'}88 100%)` }"
        >
          <div class="center gap12">
            <AppTile :icon="o.icon" :tint="o.tint" :size="52" :radius="14" />
            <div>
              <div class="bo-item-name">{{ o.item }}</div>
              <div class="bo-item-meta">
                <span class="bo-meta-pill">#{{ o.id }}</span>
                <span class="bo-meta-dot" />
                {{ o.store }}
                <span class="bo-meta-dot" />
                {{ o.date }}
              </div>
            </div>
          </div>
          <div class="center gap12">
            <AppBadge :status="o.badge" />
            <div class="bo-amount">{{ fmt(o.amount) }}</div>
          </div>
        </div>

        <!-- Tracking timeline -->
        <div class="bo-track-section">
          <div class="bo-track">
            <div
              v-for="(step, i) in trackSteps"
              :key="step.label"
              class="bo-track-node"
            >
              <!-- Connector line -->
              <div
                v-if="i > 0"
                class="bo-track-line"
                :class="i < o.stage ? 'done' : ''"
              />

              <!-- Dot -->
              <div
                class="bo-track-dot"
                :class="i < o.stage ? 'done' : i === o.stage ? 'active' : ''"
              >
                <AppIcon
                  v-if="i < o.stage"
                  name="check"
                  :size="12"
                />
                <span v-else-if="i === o.stage" class="bo-track-pulse" />
                <span v-else class="bo-track-num">{{ i + 1 }}</span>
              </div>

              <!-- Label -->
              <div
                class="bo-track-label"
                :class="i < o.stage ? 'done' : i === o.stage ? 'active' : ''"
              >{{ step.label }}</div>
            </div>
          </div>
        </div>

        <!-- Footer actions -->
        <div class="bo-card-footer">
          <div class="center gap8" style="font-size:13px;color:var(--muted)">
            <AppIcon name="shield" :size="14" style="color:var(--accent)" />
            Escrow protected · Releases 48h after delivery
          </div>
          <div class="center gap8">
            <button class="btn btn-ghost btn-sm">
              <AppIcon name="whatsapp" :size="14" /> Message seller
            </button>
            <button
              v-if="o.badge === 'Delivered'"
              class="btn btn-ghost btn-sm"
            >
              <AppIcon name="star" :size="14" /> Rate order
            </button>
            <button
              v-else
              class="btn btn-primary btn-sm"
            >
              <AppIcon name="map" :size="14" /> Track live
            </button>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="filtered.length === 0" class="empty">
        <div class="empty-icon"><AppIcon name="bag" :size="28" /></div>
        <h4>No orders found</h4>
        <p>Your orders will appear here once you've made a purchase.</p>
      </div>
    </div>

  </div>
</template>

<style scoped>
.bo-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: var(--gap); flex-wrap: wrap; }

/* Order card */
.bo-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-xl); overflow: hidden; box-shadow: var(--shadow-sm); transition: box-shadow var(--t-base); }
.bo-card:hover { box-shadow: var(--shadow-md); }
.bo-card-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; flex-wrap: wrap; gap: 12px; }
.bo-item-name { font-size: 16px; font-weight: 800; color: var(--ink); margin-bottom: 5px; }
.bo-item-meta { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--muted); font-weight: 500; flex-wrap: wrap; }
.bo-meta-pill { background: rgba(255,255,255,.7); padding: 2px 8px; border-radius: 6px; font-family: ui-monospace,'SF Mono',monospace; font-size: 11.5px; color: var(--ink-2); font-weight: 700; }
.bo-meta-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--muted-2); display: inline-block; }
.bo-amount { font-family: var(--font-head); font-size: 18px; font-weight: 900; color: var(--ink); }

/* Track section */
.bo-track-section { padding: 24px 28px; border-top: 1px solid var(--border-3); border-bottom: 1px solid var(--border-3); background: var(--surface-2); }
.bo-track { display: flex; align-items: flex-start; position: relative; }
.bo-track-node { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; position: relative; }

/* Connector line */
.bo-track-line {
  position: absolute; top: 14px; right: 50%; left: -50%; height: 2px;
  background: var(--border); transition: background var(--t-slow); z-index: 0;
}
.bo-track-line.done { background: var(--accent); }

/* Dot */
.bo-track-dot {
  width: 28px; height: 28px; border-radius: 50%;
  background: var(--surface-3); border: 2px solid var(--border);
  display: grid; place-items: center; color: var(--muted-2);
  z-index: 1; transition: all var(--t-base); flex: 0 0 28px;
}
.bo-track-dot.done { background: var(--accent); border-color: var(--accent); color: #fff; box-shadow: 0 4px 12px rgba(22,163,74,.3); }
.bo-track-dot.active { background: var(--surface); border-color: var(--accent); border-width: 3px; box-shadow: 0 0 0 4px rgba(22,163,74,.1); }
.bo-track-pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); animation: dotPulse 1.5s infinite; }
@keyframes dotPulse { 0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.4);opacity:.6} }
.bo-track-num { font-size: 11px; font-weight: 700; color: var(--muted-2); }

/* Labels */
.bo-track-label { font-size: 11.5px; font-weight: 600; color: var(--muted-2); text-align: center; }
.bo-track-label.done { color: var(--ink-2); font-weight: 700; }
.bo-track-label.active { color: var(--accent); font-weight: 700; }

/* Footer */
.bo-card-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px 24px; flex-wrap: wrap; gap: 10px; }

@media (max-width: 640px) {
  .bo-card-header { padding: 16px; }
  .bo-track-section { padding: 18px 16px; }
  .bo-card-footer { padding: 12px 16px; flex-direction: column; align-items: flex-start; }
}
</style>
