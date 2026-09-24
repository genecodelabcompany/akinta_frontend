<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { escrowService, type EscrowTxn } from '@/services/escrow'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import DatePill from '@/components/DatePill.vue'
import AppTile from '@/components/AppTile.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const escrows  = ref<EscrowTxn[]>([])
const loading  = ref(true)
const search   = ref('')
const filterStatus = ref('ALL')

onMounted(async () => {
  try {
    escrows.value = await escrowService.getSellerEscrow()
  } catch {
    escrows.value = []
  } finally {
    loading.value = false
  }
})

// ─── Stats ───────────────────────────────────────────────────────────────────
const held     = computed(() => escrows.value.filter(e => e.status === 'HELD'))
const released = computed(() => escrows.value.filter(e => e.status === 'RELEASED'))
const disputed = computed(() => escrows.value.filter(e => e.status === 'DISPUTED'))
const heldAmt  = computed(() => held.value.reduce((s, e) => s + Number(e.sellerNetAmount), 0))
const relAmt   = computed(() => released.value.reduce((s, e) => s + Number(e.sellerNetAmount), 0))

// ─── Table ────────────────────────────────────────────────────────────────────
const STATUS_OPTS = ['ALL', 'HELD', 'RELEASED', 'DISPUTED', 'REFUNDED']

const filtered = computed(() => {
  let list = escrows.value
  if (filterStatus.value !== 'ALL') list = list.filter(e => e.status === filterStatus.value)
  if (search.value.trim()) {
    const q = search.value.toLowerCase()
    list = list.filter(e =>
      e.order?.orderNumber?.toLowerCase().includes(q) ||
      e.order?.items?.[0]?.product?.name?.toLowerCase().includes(q) ||
      buyerName(e).toLowerCase().includes(q)
    )
  }
  return list
})

function buyerName(e: EscrowTxn) {
  const b = e.order?.buyer
  return b ? `${b.firstName} ${b.lastName}` : '—'
}

function productLabel(e: EscrowTxn) {
  return e.order?.items?.[0]?.product?.name ?? '—'
}

function heldFor(e: EscrowTxn) {
  const ms = Date.now() - new Date(e.heldAt).getTime()
  const days = Math.floor(ms / 86_400_000)
  if (days === 0) return 'Today'
  return days === 1 ? '1 day' : `${days} days`
}

function fmtDate(d?: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// ─── Detail drawer ────────────────────────────────────────────────────────────
const selected = ref<EscrowTxn | null>(null)
const openDetail = (e: EscrowTxn) => { selected.value = e }
const closeDetail = () => { selected.value = null }

// ─── Badge mapping ───────────────────────────────────────────────────────────
const STATUS_LABEL: Record<string, string> = {
  HELD: 'Held', RELEASED: 'Released', DISPUTED: 'Disputed',
  REFUNDED: 'Refunded', PARTIALLY_RELEASED: 'Partial', CANCELLED: 'Cancelled',
}
const STATUS_COLOR: Record<string, string> = {
  HELD:       '#1d4ed8', RELEASED: '#15803d', DISPUTED: '#d97706',
  REFUNDED:   '#6b7280', PARTIALLY_RELEASED: '#7c3aed', CANCELLED: '#ef4444',
}
const STATUS_BG: Record<string, string> = {
  HELD:       '#eff6ff', RELEASED: '#f0fdf4', DISPUTED: '#fffbeb',
  REFUNDED:   '#f9fafb', PARTIALLY_RELEASED: '#f5f3ff', CANCELLED: '#fef2f2',
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Escrow" sub="Buyer-protected funds held until delivery is confirmed">
      <DatePill />
    </PageHead>

    <!-- Stats -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="shield" tint="violet" label="Currently held"    :value="fmt(heldAmt)"      :foot="`${held.length} order${held.length !== 1 ? 's' : ''}`" delta="—" :up="true" />
      <StatCard icon="check"  tint="green"  label="Released (total)"  :value="fmt(relAmt)"       :foot="`${released.length} orders paid out`" delta="—" :up="true" />
      <StatCard icon="clock"  tint="gold"   label="All time held"     :value="String(escrows.length)" foot="orders" delta="—" :up="true" />
      <StatCard icon="x"      tint="rose"   label="Disputed"          :value="String(disputed.length)" foot="open cases" delta="—" :up="false" />
    </div>

    <!-- Info banner -->
    <div class="esc-info-banner">
      <AppIcon name="shield" :size="18" style="color:#1d4ed8;flex:0 0 18px" />
      <div>
        <strong>How KINTA Escrow works:</strong>
        When a buyer places an order, funds are held securely in escrow. Upon the buyer confirming delivery (or 48 h after the delivery scan), the net amount is automatically credited to your store balance.
      </div>
    </div>

    <!-- Table -->
    <div class="card">
      <div class="esc-table-head">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Escrow Transactions</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">
            <template v-if="loading">Loading…</template>
            <template v-else>{{ filtered.length }} of {{ escrows.length }} record{{ escrows.length !== 1 ? 's' : '' }}</template>
          </p>
        </div>
        <div class="center gap8">
          <!-- Status filter -->
          <div class="esc-filter-tabs">
            <button
              v-for="s in STATUS_OPTS"
              :key="s"
              :class="['esc-filter-btn', filterStatus === s ? 'on' : '']"
              @click="filterStatus = s"
            >{{ s === 'ALL' ? 'All' : STATUS_LABEL[s] ?? s }}</button>
          </div>
          <div class="search" style="min-width:200px">
            <AppIcon name="search" :size="16" />
            <input v-model="search" placeholder="Search orders, items…" />
          </div>
        </div>
      </div>

      <!-- Loading skeleton -->
      <div v-if="loading" style="padding:20px 24px;display:flex;flex-direction:column;gap:12px">
        <div v-for="i in 5" :key="i" style="height:48px;border-radius:10px;background:linear-gradient(90deg,var(--surface-2) 25%,var(--surface-3) 50%,var(--surface-2) 75%);background-size:200% 100%;animation:shimmer 1.4s infinite" />
      </div>

      <template v-else-if="filtered.length">
        <table class="tbl">
          <thead>
            <tr>
              <th>Order</th>
              <th>Buyer</th>
              <th>Item</th>
              <th>Held for</th>
              <th>Status</th>
              <th class="right">Total</th>
              <th class="right">Your Net</th>
              <th class="right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in filtered" :key="e.id" class="esc-row" @click="openDetail(e)" style="cursor:pointer">
              <td>
                <span class="esc-order-id">#{{ e.order?.orderNumber ?? e.orderId.slice(-8) }}</span>
              </td>
              <td>
                <div class="cell-strong" style="font-size:13.5px">{{ buyerName(e) }}</div>
              </td>
              <td class="cell-mut">{{ productLabel(e) }}</td>
              <td>
                <div class="esc-held-pill">
                  <AppIcon name="clock" :size="13" />
                  {{ heldFor(e) }}
                </div>
              </td>
              <td>
                <span
                  class="esc-status-badge"
                  :style="{ background: STATUS_BG[e.status], color: STATUS_COLOR[e.status] }"
                >{{ STATUS_LABEL[e.status] ?? e.status }}</span>
              </td>
              <td class="right">
                <span style="font-family:var(--font-head);font-size:14px;font-weight:700;color:var(--muted)">
                  {{ fmt(Number(e.totalAmount)) }}
                </span>
              </td>
              <td class="right">
                <span style="font-family:var(--font-head);font-size:14px;font-weight:800;color:var(--ink)">
                  {{ fmt(Number(e.sellerNetAmount)) }}
                </span>
              </td>
              <td class="right" @click.stop>
                <button v-if="e.status === 'DISPUTED'" class="btn btn-ghost btn-sm" @click="openDetail(e)">
                  <AppIcon name="eye" :size="13" /> View case
                </button>
                <button v-else-if="e.status === 'RELEASED'" class="btn btn-xs esc-released-btn" disabled>
                  Released
                </button>
                <button v-else-if="e.status === 'REFUNDED'" class="btn btn-xs esc-refunded-btn" disabled>
                  Refunded
                </button>
                <button v-else class="btn btn-ghost btn-sm" @click="openDetail(e)">
                  <AppIcon name="eye" :size="13" /> Details
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </template>

      <div v-else-if="!loading" class="empty">
        <div class="empty-icon"><AppIcon name="shield" :size="26" /></div>
        <h4>No escrow records</h4>
        <p>Escrow transactions appear here once buyers place paid orders.</p>
      </div>

      <div class="esc-table-foot">
        <span class="cell-mut">
          Total held: <strong style="color:var(--ink)">{{ fmt(heldAmt) }}</strong>
          &nbsp;·&nbsp;
          Total released: <strong style="color:#15803d">{{ fmt(relAmt) }}</strong>
        </span>
      </div>
    </div>

    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <!-- Escrow Detail Drawer                                                    -->
    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="selected">
        <div class="modal-scrim" @click="closeDetail" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:460px">

            <!-- Header -->
            <div class="between" style="margin-bottom:20px">
              <div class="center gap12">
                <AppTile icon="shield" tint="violet" :size="42" :radius="12" />
                <div>
                  <h3 style="font-size:17px;font-weight:800">Escrow Details</h3>
                  <div class="muted" style="font-size:12.5px">#{{ selected.order?.orderNumber ?? selected.orderId.slice(-8) }}</div>
                </div>
              </div>
              <button class="icon-btn" @click="closeDetail"><AppIcon name="x" /></button>
            </div>

            <!-- Status -->
            <div style="text-align:center;margin-bottom:24px">
              <span
                class="esc-status-badge"
                style="font-size:14px;padding:8px 20px"
                :style="{ background: STATUS_BG[selected.status], color: STATUS_COLOR[selected.status] }"
              >{{ STATUS_LABEL[selected.status] ?? selected.status }}</span>
            </div>

            <!-- Breakdown -->
            <div class="esc-breakdown">
              <div class="esc-br-row">
                <span>Order Total</span>
                <strong>{{ fmt(Number(selected.totalAmount)) }}</strong>
              </div>
              <div class="esc-br-row">
                <span>Platform Commission</span>
                <strong style="color:var(--danger)">− {{ fmt(Number(selected.commissionAmount)) }}</strong>
              </div>
              <div class="esc-br-row">
                <span>Referral Reward</span>
                <strong style="color:var(--danger)">− {{ fmt(Number(selected.referralReward)) }}</strong>
              </div>
              <div class="esc-br-row">
                <span>Delivery Margin</span>
                <strong style="color:var(--danger)">− {{ fmt(Number(selected.deliveryMargin)) }}</strong>
              </div>
              <div class="esc-br-row esc-br-total">
                <span>Your Net Amount</span>
                <strong style="color:#15803d;font-size:17px">{{ fmt(Number(selected.sellerNetAmount)) }}</strong>
              </div>
            </div>

            <!-- Dates -->
            <div class="esc-date-row">
              <div>
                <div class="esc-date-lbl">Held on</div>
                <div class="esc-date-val">{{ fmtDate(selected.heldAt) }}</div>
              </div>
              <div v-if="selected.releasedAt">
                <div class="esc-date-lbl">Released on</div>
                <div class="esc-date-val" style="color:#15803d">{{ fmtDate(selected.releasedAt) }}</div>
              </div>
              <div v-if="selected.refundedAt">
                <div class="esc-date-lbl">Refunded on</div>
                <div class="esc-date-val" style="color:var(--danger)">{{ fmtDate(selected.refundedAt) }}</div>
              </div>
            </div>

            <div v-if="selected.notes" style="margin-top:14px;font-size:13px;color:var(--muted);background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px">
              {{ selected.notes }}
            </div>

            <button class="btn btn-ghost" style="width:100%;justify-content:center;margin-top:20px" @click="closeDetail">Close</button>
          </div>
        </div>
      </template>
    </Teleport>

  </div>
</template>

<style scoped>
@keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }

.esc-info-banner {
  display:flex;align-items:flex-start;gap:12px;background:#eff6ff;
  border:1px solid #bfdbfe;border-radius:var(--r);padding:14px 18px;
  margin-bottom:var(--gap);font-size:13.5px;color:#1e3a5f;line-height:1.5;
}
.esc-table-head { display:flex;align-items:flex-start;justify-content:space-between;padding:var(--pad) var(--pad) 16px;gap:16px;flex-wrap:wrap; }
.esc-order-id   { font-family:ui-monospace,'SF Mono',Menlo,monospace;font-size:13px;font-weight:700;color:var(--accent); }
.esc-held-pill  { display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--muted);background:var(--surface-3);padding:3px 9px;border-radius:20px;font-weight:600; }
.esc-status-badge { display:inline-flex;align-items:center;font-size:12px;font-weight:700;padding:3px 10px;border-radius:8px; }
.esc-released-btn { background:var(--green-soft);color:var(--green-700,#15803d);border:none;opacity:.8; }
.esc-refunded-btn { background:var(--surface-2);color:var(--muted);border:none;opacity:.8; }
.esc-table-foot { display:flex;align-items:center;justify-content:space-between;padding:14px var(--pad);border-top:1px solid var(--border-3); }
.esc-row:hover td { background:var(--surface-2); }
.esc-row:hover td:first-child { border-radius:var(--r) 0 0 var(--r); }
.esc-row:hover td:last-child  { border-radius:0 var(--r) var(--r) 0; }

.esc-filter-tabs  { display:flex;padding:3px;background:var(--surface-3);border:1px solid var(--border);border-radius:10px;gap:2px; }
.esc-filter-btn   { padding:5px 12px;border-radius:8px;border:none;background:none;font-weight:600;font-size:12.5px;color:var(--muted);cursor:pointer;transition:all var(--t-fast); }
.esc-filter-btn.on { background:var(--surface);color:var(--ink);box-shadow:var(--shadow-xs); }

/* Detail drawer */
.esc-breakdown { border:1px solid var(--border);border-radius:12px;overflow:hidden;margin-bottom:14px; }
.esc-br-row    { display:flex;justify-content:space-between;align-items:center;padding:11px 16px;border-bottom:1px solid var(--border-3);font-size:14px; }
.esc-br-row span { color:var(--muted); }
.esc-br-total  { background:var(--surface-2);border-bottom:none; }
.esc-br-total span { color:var(--ink);font-weight:700; }

.esc-date-row { display:flex;gap:24px;margin-top:4px; }
.esc-date-lbl { font-size:11.5px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.04em;margin-bottom:3px; }
.esc-date-val { font-size:14px;font-weight:700;color:var(--ink); }
</style>
