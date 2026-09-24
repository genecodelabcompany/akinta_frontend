<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { useOrdersStore } from '@/composables/useOrdersStore'
import { escrowService } from '@/services/escrow'
import { TINTS } from '@/data'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import KintaMap, { type MapMarker } from '@/components/KintaMap.vue'

const currency    = inject(CurrencyKey)!
const fmt         = computed(() => currency.fmt.value)
const router      = useRouter()
const ordersStore = useOrdersStore()
const loading     = ref(true)

onMounted(async () => {
  await ordersStore.fetchOrders()
  loading.value = false
})

const tab     = ref('Active')
const searchQ = ref('')
const trackSteps = [
  { label: 'Placed',    icon: 'receipt' },
  { label: 'Confirmed', icon: 'check'   },
  { label: 'Picked up', icon: 'bag'     },
  { label: 'In transit',icon: 'truck'   },
  { label: 'Delivered', icon: 'home'    },
]

const filtered = computed(() => {
  let list = ordersStore.orders.value
  if (searchQ.value) list = list.filter(o =>
    o.item.toLowerCase().includes(searchQ.value.toLowerCase()) ||
    o.id.toLowerCase().includes(searchQ.value.toLowerCase())
  )
  return list
})

// ── Message seller ────────────────────────────────────────────────────────────
function messageSeller(store: string) {
  router.push({ path: '/buyer/messages', query: { store } })
}

// ── Track live modal ──────────────────────────────────────────────────────────
import type { BuyerOrder as Order } from '@/composables/useOrdersStore'  // type alias for clarity
const trackingOrder = ref<Order | null>(null)

// Demo coords in Accra — rider between seller and buyer address
const ROUTE_COORDS: Record<string, { seller: [number,number]; rider: [number,number]; buyer: [number,number] }> = {
  KNT12345: { seller: [-0.176, 5.568], rider: [-0.155, 5.572], buyer: [-0.207, 5.545] },
  KNT12344: { seller: [-0.135, 5.582], rider: [-0.160, 5.565], buyer: [-0.240, 5.555] },
  KNT12343: { seller: [-0.003, 5.630], rider: [-0.090, 5.605], buyer: [-0.187, 5.603] },
}

const trackMarkers = computed<MapMarker[]>(() => {
  if (!trackingOrder.value) return []
  const coords = ROUTE_COORDS[trackingOrder.value.id] ?? ROUTE_COORDS.KNT12345
  return [
    { lng: coords.seller[0], lat: coords.seller[1], color: '#3b82f6', popup: `<b>${trackingOrder.value.store}</b><br>Seller / Pickup` },
    { lng: coords.rider[0],  lat: coords.rider[1],  color: '#f59e0b', popup: `<b>🛵 Rider</b><br>En route to you` },
    { lng: coords.buyer[0],  lat: coords.buyer[1],  color: '#16a34a', popup: `<b>Your address</b><br>Delivery destination` },
  ]
})

const trackCenter = computed<[number,number]>(() => {
  if (!trackingOrder.value) return [-0.187, 5.603]
  const coords = ROUTE_COORDS[trackingOrder.value.id] ?? ROUTE_COORDS.KNT12345
  return [
    (coords.seller[0] + coords.buyer[0]) / 2,
    (coords.seller[1] + coords.buyer[1]) / 2,
  ]
})

function openTrack(o: Order) { trackingOrder.value = o }
function closeTrack()        { trackingOrder.value = null }

// ── Rate order modal ──────────────────────────────────────────────────────────
const ratingOrder   = ref<Order | null>(null)
const ratingValue   = ref(0)
const ratingHover   = ref(0)
const ratingComment = ref('')
const ratingDone    = ref(false)
const ratingBusy    = ref(false)

const ratedOrders = ref<Set<string>>(new Set())

function openRate(o: Order) {
  ratingOrder.value   = o
  ratingValue.value   = 0
  ratingHover.value   = 0
  ratingComment.value = ''
  ratingDone.value    = false
}
function closeRate() { if (!ratingBusy.value) ratingOrder.value = null }

async function submitRate() {
  if (!ratingValue.value || ratingBusy.value) return
  ratingBusy.value = true
  await new Promise(r => setTimeout(r, 900))
  ratingBusy.value = false
  ratingDone.value = true
  ratedOrders.value.add(ratingOrder.value!.id)
  await new Promise(r => setTimeout(r, 1300))
  ratingOrder.value = null
}

const STAR_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent']

// ── Confirm Delivery ──────────────────────────────────────────────────────────
const confirmingOrder   = ref<Order | null>(null)
const confirmBusy       = ref(false)
const confirmDone       = ref(false)
const confirmError      = ref('')
const confirmedOrders   = ref<Set<string>>(new Set())

function openConfirm(o: Order) {
  confirmingOrder.value = o
  confirmDone.value     = false
  confirmError.value    = ''
}
function closeConfirm() { if (!confirmBusy.value) confirmingOrder.value = null }

async function submitConfirm() {
  if (!confirmingOrder.value || confirmBusy.value) return
  confirmBusy.value  = true
  confirmError.value = ''
  try {
    await escrowService.confirmDelivery(confirmingOrder.value.id)
    confirmDone.value = true
    confirmedOrders.value.add(confirmingOrder.value.id)
  } catch (e: any) {
    confirmError.value = e?.response?.data?.message ?? 'Could not confirm delivery. Please try again.'
  } finally {
    confirmBusy.value = false
  }
}

// ── Open Dispute ──────────────────────────────────────────────────────────────
const disputeOrder   = ref<Order | null>(null)
const disputeBusy    = ref(false)
const disputeDone    = ref(false)
const disputeError   = ref('')
const disputedOrders = ref<Set<string>>(new Set())
const disputeForm    = ref({ reason: '', description: '' })

function openDisputeModal(o: Order) {
  disputeOrder.value  = o
  disputeDone.value   = false
  disputeError.value  = ''
  disputeForm.value   = { reason: '', description: '' }
}
function closeDispute() { if (!disputeBusy.value) disputeOrder.value = null }

async function submitDispute() {
  if (!disputeOrder.value || disputeBusy.value) return
  if (!disputeForm.value.reason.trim())      { disputeError.value = 'Please enter a reason.'; return }
  if (!disputeForm.value.description.trim()) { disputeError.value = 'Please describe the issue.'; return }
  disputeBusy.value  = true
  disputeError.value = ''
  try {
    await escrowService.openDispute({
      orderId:     disputeOrder.value.id,
      reason:      disputeForm.value.reason,
      description: disputeForm.value.description,
    })
    disputeDone.value = true
    disputedOrders.value.add(disputeOrder.value.id)
  } catch (e: any) {
    disputeError.value = e?.response?.data?.message ?? 'Could not open dispute. Please try again.'
  } finally {
    disputeBusy.value = false
  }
}

// Stages >= 2 means order is at least picked up — escrow actions are available
function canConfirmDelivery(o: Order) {
  return o.stage >= 2 && !confirmedOrders.value.has(o.id) && o.badge !== 'Completed' && o.badge !== 'Cancelled'
}
function canOpenDispute(o: Order) {
  return o.stage >= 2 && !disputedOrders.value.has(o.id) && o.badge !== 'Completed' && o.badge !== 'Cancelled'
}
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
            <button class="btn btn-ghost btn-sm" @click="messageSeller(o.store)">
              <AppIcon name="whatsapp" :size="14" /> Message seller
            </button>
            <button
              v-if="o.badge === 'Delivered'"
              class="btn btn-ghost btn-sm"
              :class="ratedOrders.has(o.id) ? 'rated' : ''"
              @click="ratedOrders.has(o.id) ? null : openRate(o)"
            >
              <AppIcon name="star" :size="14" />
              {{ ratedOrders.has(o.id) ? 'Rated ✓' : 'Rate order' }}
            </button>
            <button
              v-else
              class="btn btn-primary btn-sm"
              @click="openTrack(o)"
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

    <!-- ── Rate Order Modal ──────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="ratingOrder">
        <div class="modal-scrim" @click="closeRate" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:420px;width:100%">

            <!-- Success -->
            <div v-if="ratingDone" style="display:flex;flex-direction:column;align-items:center;text-align:center;padding:20px 12px 8px;gap:12px">
              <div style="width:62px;height:62px;border-radius:50%;background:#fbbf24;display:grid;place-items:center;box-shadow:0 8px 24px rgba(251,191,36,.35)">
                <AppIcon name="star" :size="28" style="color:#fff" />
              </div>
              <h3 style="margin:0;font-size:19px;font-weight:900;color:var(--ink)">Thanks for rating!</h3>
              <p class="muted" style="margin:0;font-size:13.5px">Your review helps other buyers and rewards great sellers.</p>
            </div>

            <template v-else>
              <div class="between" style="margin-bottom:20px">
                <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">Rate your order</h3>
                <button class="icon-btn" @click="closeRate"><AppIcon name="x" /></button>
              </div>

              <!-- Order ref -->
              <div style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--surface-2);border-radius:12px;margin-bottom:20px">
                <AppTile :icon="ratingOrder.icon" :tint="ratingOrder.tint" :size="38" :radius="10" />
                <div>
                  <div style="font-size:14px;font-weight:700;color:var(--ink)">{{ ratingOrder.item }}</div>
                  <div style="font-size:12px;color:var(--muted)">{{ ratingOrder.store }} · #{{ ratingOrder.id }}</div>
                </div>
              </div>

              <!-- Stars -->
              <div style="text-align:center;margin-bottom:20px">
                <div style="font-size:13.5px;font-weight:600;color:var(--muted);margin-bottom:12px">How was your experience?</div>
                <div style="display:flex;justify-content:center;gap:6px">
                  <button
                    v-for="n in 5"
                    :key="n"
                    class="star-btn"
                    :class="{ filled: n <= (ratingHover || ratingValue) }"
                    @mouseenter="ratingHover = n"
                    @mouseleave="ratingHover = 0"
                    @click="ratingValue = n"
                  >
                    <AppIcon name="star" :size="34" />
                  </button>
                </div>
                <div style="font-size:13px;font-weight:700;color:var(--ink);margin-top:8px;min-height:20px">
                  {{ STAR_LABELS[ratingHover || ratingValue] }}
                </div>
              </div>

              <!-- Comment -->
              <div>
                <label class="form-label">Leave a comment (optional)</label>
                <textarea
                  v-model="ratingComment"
                  class="form-input"
                  rows="3"
                  style="resize:vertical;font-family:inherit"
                  placeholder="What did you love? Any suggestions for the seller?"
                />
              </div>

              <div class="between" style="margin-top:20px;gap:10px">
                <button class="btn btn-ghost" @click="closeRate">Skip</button>
                <button
                  class="btn btn-primary"
                  :disabled="!ratingValue || ratingBusy"
                  @click="submitRate"
                >
                  <AppIcon v-if="ratingBusy" name="sparkles" :size="15" />
                  <AppIcon v-else name="star" :size="15" />
                  {{ ratingBusy ? 'Submitting…' : 'Submit review' }}
                </button>
              </div>
            </template>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Live Tracking Modal ────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="trackingOrder">
        <div class="modal-scrim" @click="closeTrack" />
        <div class="modal-wrap bo-track-wrap">
          <div class="modal-card bo-track-modal">

            <!-- Header -->
            <div class="between" style="margin-bottom:16px">
              <div>
                <div style="font-size:17px;font-weight:800;color:var(--ink)">{{ trackingOrder.item }}</div>
                <div style="font-size:12.5px;color:var(--muted);margin-top:3px">
                  #{{ trackingOrder.id }} · {{ trackingOrder.store }}
                </div>
              </div>
              <button class="icon-btn" @click="closeTrack"><AppIcon name="x" /></button>
            </div>

            <!-- Status pills -->
            <div class="bo-track-pills">
              <div class="bo-track-pill blue">
                <AppIcon name="bag" :size="13" /> {{ trackingOrder.store }}
              </div>
              <div class="bo-track-arrow">→</div>
              <div class="bo-track-pill amber">
                <AppIcon name="truck" :size="13" /> Rider en route
              </div>
              <div class="bo-track-arrow">→</div>
              <div class="bo-track-pill green">
                <AppIcon name="home" :size="13" /> Your address
              </div>
            </div>

            <!-- Map -->
            <div style="border-radius:12px;overflow:hidden;margin-top:16px">
              <KintaMap
                :markers="trackMarkers"
                :center="trackCenter"
                :zoom="12"
                height="320px"
              />
            </div>

            <!-- Legend -->
            <div class="bo-track-legend">
              <span><span class="bo-leg-dot" style="background:#3b82f6" /> Seller pickup</span>
              <span><span class="bo-leg-dot" style="background:#f59e0b" /> Rider location</span>
              <span><span class="bo-leg-dot" style="background:#16a34a" /> Your address</span>
            </div>

            <!-- Escrow note -->
            <div class="center gap8" style="font-size:12.5px;color:var(--muted);margin-top:14px">
              <AppIcon name="shield" :size="13" style="color:var(--accent)" />
              Escrow protected — payment releases 48h after delivery confirmation
            </div>

          </div>
        </div>
      </template>
    </Teleport>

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

/* Tracking modal */
.bo-track-wrap .modal-card { max-width: 560px; }
.bo-track-modal { display: flex; flex-direction: column; }

.bo-track-pills {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.bo-track-pill {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12.5px; font-weight: 700; padding: 5px 12px;
  border-radius: 20px;
}
.bo-track-pill.blue  { background: #dbeafe; color: #1d4ed8; }
.bo-track-pill.amber { background: #fef3c7; color: #92400e; }
.bo-track-pill.green { background: #dcfce7; color: #15803d; }
.bo-track-arrow { font-size: 16px; color: var(--muted-2); }

.bo-track-legend {
  display: flex; align-items: center; justify-content: center; gap: 18px;
  font-size: 12px; font-weight: 600; color: var(--muted); margin-top: 10px;
}
.bo-track-legend span { display: flex; align-items: center; gap: 5px; }
.bo-leg-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }

.star-btn { background: none; border: none; cursor: pointer; color: var(--border); transition: color var(--t-fast), transform var(--t-fast); padding: 2px; }
.star-btn:hover { transform: scale(1.15); }
.star-btn.filled { color: #fbbf24; }
.btn.rated { opacity: .6; cursor: default; }

@media (max-width: 640px) {
  .bo-card-header { padding: 16px; }
  .bo-track-section { padding: 18px 16px; }
  .bo-card-footer { padding: 12px 16px; flex-direction: column; align-items: flex-start; }
}
</style>
