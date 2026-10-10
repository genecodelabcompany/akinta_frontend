<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data/logistics'
import { logisticsService } from '@/services/logistics'
import { walletService } from '@/services/wallet'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const router = useRouter()
const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const rawJobs = ref<any[]>([])
const txns = ref<any[]>([])
const riderBalance = ref(0)

const STATUS_MAP: Record<string, string> = { AVAILABLE: 'assigned', ASSIGNED: 'assigned', ACCEPTED: 'accepted', PICKED_UP: 'picked_up', IN_TRANSIT: 'in_transit', DELIVERED: 'delivered', FAILED: 'failed', DISPUTED: 'disputed' }
const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }
function addr(s: any) { try { const o = typeof s === 'string' ? JSON.parse(s) : s; return o?.city || o?.line1 || '—' } catch { return '—' } }

const jobs = computed(() =>
  rawJobs.value.map((j) => ({
    id: j.id,
    item: `Order #${(j.shipment?.order?.orderNumber || j.id).slice(-6)}`,
    from: addr(j.shipment?.pickupAddress),
    to: addr(j.shipment?.deliveryAddress),
    distance: j.distance ? `${j.distance} km` : '—',
    eta: '—',
    amount: Number(j.earnAmount || 0),
    tint: tintFor(j.id),
    icon: 'truck',
    priority: (j.priority || 'NORMAL').toLowerCase(),
    status: STATUS_MAP[j.status] || 'assigned',
    date: new Date(j.createdAt).toLocaleDateString(),
  })),
)

const activeJobs = computed(() => jobs.value.filter((j) => ['in_transit', 'picked_up'].includes(j.status)))
const assignedJobs = computed(() => jobs.value.filter((j) => ['assigned', 'accepted'].includes(j.status)))
const completedToday = computed(() => jobs.value.filter((j) => j.status === 'delivered'))
const urgentJobs = computed(() => jobs.value.filter((j) => j.priority === 'urgent' && j.status !== 'delivered'))
const failedJobs = computed(() => jobs.value.filter((j) => j.status === 'failed'))
const disputedJobs = computed(() => jobs.value.filter((j) => j.status === 'disputed'))

const totalEarnings = computed(() => txns.value.filter((t) => t.dir === 'in').reduce((s, t) => s + t.amount, 0))
const todayEarnings = computed(() => txns.value.filter((t) => t.dir === 'in' && t.today).reduce((s, t) => s + t.amount, 0))
const totalBonuses = computed(() => 0)
const avgRating = computed(() => '5.0')
const successRate = computed(() => {
  const finished = jobs.value.filter((j) => ['delivered', 'failed'].includes(j.status)).length
  const delivered = completedToday.value.length
  return finished ? Math.round((delivered / finished) * 100) : 100
})

const kpis = computed(() => {
  const f = fmt.value
  return [
    { icon: 'truck', tint: 'blue', label: 'Active Deliveries', value: String(activeJobs.value.length), sub: `${assignedJobs.value.length} queued`, up: true, delta: '' },
    { icon: 'check', tint: 'green', label: 'Completed', value: String(completedToday.value.length), sub: 'delivered', up: true, delta: '' },
    { icon: 'dollar', tint: 'green', label: 'Earnings Today', value: f(todayEarnings.value, { decimals: 0 }), sub: 'credited', up: true, delta: '' },
    { icon: 'chart', tint: 'violet', label: 'Total Earnings', value: f(totalEarnings.value, { decimals: 0 }), sub: 'all time', up: true, delta: '' },
    { icon: 'wallet', tint: 'gold', label: 'Wallet Balance', value: f(riderBalance.value, { decimals: 0 }), sub: 'available', up: true, delta: '' },
    { icon: 'truck', tint: 'teal', label: 'Total Jobs', value: String(jobs.value.length), sub: 'assigned to you', up: true, delta: '' },
    { icon: 'star', tint: 'gold', label: 'Success Rate', value: `${successRate.value}%`, sub: 'deliveries completed', up: true, delta: '' },
    { icon: 'heart', tint: 'rose', label: 'Rating', value: avgRating.value, sub: 'your rating', up: true, delta: '' },
  ]
})

const weekEarnings = totalEarnings

const IN_TYPES = ['CREDIT', 'ESCROW_RELEASE', 'TOPUP', 'REFERRAL_REWARD', 'REFUND', 'COMMISSION']
const recentTxns = computed(() =>
  txns.value.slice(0, 5).map((t) => ({ id: t.id, order: t.id, status: 'Delivered', earnings: t.amount, bonus: 0, fee: 0, date: t.date })),
)

async function load() {
  try {
    rawJobs.value = (await logisticsService.myJobs()) || []
    const wallets = (await walletService.getMyWallets()) || []
    const w = wallets.find((x: any) => x.type === 'SELLER' && x.currency === 'GHS') || wallets.find((x: any) => x.type === 'SELLER')
    riderBalance.value = Number(w?.balance || 0)
    if (w?.id) {
      const res = await walletService.getTransactions(w.id, { limit: 50 })
      const items = Array.isArray(res) ? res : (res as any)?.items || []
      const todayStr = new Date().toDateString()
      txns.value = items.map((t: any) => ({
        id: t.reference?.slice(-8) || t.id.slice(-8),
        amount: Number(t.amount),
        dir: IN_TYPES.includes(t.type) ? 'in' : 'out',
        date: new Date(t.createdAt).toLocaleDateString(),
        today: new Date(t.createdAt).toDateString() === todayStr,
      }))
    }
  } catch { /* surfaced globally */ }
}
onMounted(load)

function openJob() { router.push('/logistics/jobs') }

/* ── Status label mapping ──────────────────────────────────── */
const statusLabel: Record<string, string> = {
  assigned: 'Assigned', accepted: 'Accepted', picked_up: 'Picked Up',
  in_transit: 'In Transit', delivered: 'Delivered', failed: 'Failed', disputed: 'Disputed',
}
const statusColor: Record<string, string> = {
  assigned: '#64748B', accepted: '#3B82F6', picked_up: '#F59E0B',
  in_transit: '#16A34A', delivered: '#22C55E', failed: '#EF4444', disputed: '#8B5CF6',
}
function statusBg(s: string) {
  const map: Record<string, string> = {
    assigned: '#f1f5f9', accepted: '#eff6ff', picked_up: '#fef9c3',
    in_transit: '#dcfce7', delivered: '#dcfce7', failed: '#fef2f2', disputed: '#f5f3ff',
  }
  return map[s] ?? '#f1f5f9'
}
</script>

<template>
  <div class="view-anim">

    <!-- ═══ COMMAND HEADER ═══ -->
    <div class="ld-command-bar">
      <div class="ld-cb-left">
        <div class="ld-live-pill">
          <span class="ld-live-dot" />
          LIVE
        </div>
        <div>
          <h2 class="ld-cb-title">Control Centre</h2>
          <p class="ld-cb-sub">Real-time logistics operations · Today, {{ new Date().toLocaleDateString('en-GH', { weekday:'long', day:'numeric', month:'long' }) }}</p>
        </div>
      </div>
      <div class="ld-cb-right">
        <!-- Alert pills -->
        <button v-if="urgentJobs.length" class="ld-alert-pill urgent" @click="router.push('/logistics/jobs')">
          <AppIcon name="zap" :size="13" />
          {{ urgentJobs.length }} urgent
        </button>
        <button v-if="failedJobs.length" class="ld-alert-pill failed" @click="router.push('/logistics/jobs')">
          <AppIcon name="x" :size="13" />
          {{ failedJobs.length }} failed
        </button>
        <button v-if="disputedJobs.length" class="ld-alert-pill disputed" @click="router.push('/logistics/jobs')">
          <AppIcon name="megaphone" :size="13" />
          {{ disputedJobs.length }} disputed
        </button>
        <button class="btn btn-primary btn-sm" @click="router.push('/logistics/jobs')">
          <AppIcon name="plus" :size="14" /> Accept jobs
        </button>
      </div>
    </div>

    <!-- ═══ 8-CARD KPI GRID ═══ -->
    <div class="ld-kpi-grid">
      <div
        v-for="k in kpis"
        :key="k.label"
        class="ld-kpi-card"
      >
        <div class="ld-kpi-header">
          <div
            class="ld-kpi-icon"
            :style="{ background: TINTS[k.tint][0], color: TINTS[k.tint][1] }"
          >
            <AppIcon :name="k.icon" :size="18" />
          </div>
          <div
            class="ld-kpi-delta"
            :style="{ color: k.up ? '#15803d' : 'var(--danger)', background: k.up ? '#dcfce7' : 'var(--danger-soft)' }"
          >
            <AppIcon :name="k.up ? 'arrowUp' : 'arrowDown'" :size="10" />
            {{ k.delta }}
          </div>
        </div>
        <div class="ld-kpi-value">{{ k.value }}</div>
        <div class="ld-kpi-label">{{ k.label }}</div>
        <div class="ld-kpi-sub">{{ k.sub }}</div>
      </div>
    </div>

    <!-- ═══ MAIN GRID ═══ -->
    <div class="ld-main-grid">

      <!-- Left: Active jobs -->
      <div class="ld-section-card">
        <div class="ld-section-head">
          <div>
            <h3 class="ld-section-title">Active Deliveries</h3>
            <p class="ld-section-sub">{{ activeJobs.length }} in motion · {{ assignedJobs.length }} queued</p>
          </div>
          <button class="link" @click="router.push('/logistics/jobs')">View all →</button>
        </div>

        <div class="ld-job-list">
          <div
            v-for="j in [...activeJobs, ...assignedJobs].slice(0, 6)"
            :key="j.id"
            class="ld-job-card"
            @click="openJob()"
          >
            <div class="ld-job-icon" :style="{ background: TINTS[j.tint][0], color: TINTS[j.tint][1] }">
              <AppIcon :name="j.icon" :size="20" />
            </div>

            <div class="ld-job-body">
              <div class="ld-job-top">
                <span class="ld-job-name">{{ j.item }}</span>
                <span
                  class="ld-job-status"
                  :style="{ background: statusBg(j.status), color: statusColor[j.status] }"
                >{{ statusLabel[j.status] }}</span>
              </div>
              <div class="ld-job-route">
                <AppIcon name="map" :size="12" style="flex:0 0 12px" />
                {{ j.from.split(' ').slice(0, 2).join(' ') }}
                <AppIcon name="chevR" :size="12" />
                {{ j.to.split(' ').slice(0, 2).join(' ') }}
              </div>
              <div class="ld-job-meta">
                <span><AppIcon name="truck" :size="12" />{{ j.distance }}</span>
                <span><AppIcon name="clock" :size="12" />ETA {{ j.eta }}</span>
                <span v-if="j.priority === 'urgent'" class="ld-urgent-tag">
                  <AppIcon name="zap" :size="11" />URGENT
                </span>
              </div>
            </div>

            <div class="ld-job-amount">{{ fmt(j.amount) }}</div>
          </div>

          <!-- Empty state -->
          <div v-if="activeJobs.length === 0 && assignedJobs.length === 0" class="empty" style="padding:32px 24px">
            <div class="empty-icon"><AppIcon name="truck" :size="24" /></div>
            <h4>No active deliveries</h4>
            <p>Accept new jobs to get started.</p>
          </div>
        </div>
      </div>

      <!-- Right column -->
      <div class="ld-right-col">

        <!-- Today's earnings card -->
        <div class="ld-earnings-card">
          <div class="ld-ec-bg" />
          <div class="ld-ec-inner">
            <div class="ld-ec-label">Today's Earnings</div>
            <div class="ld-ec-amount">{{ fmt(todayEarnings, { decimals: 0 }) }}</div>
            <div class="ld-ec-row">
              <div class="ld-ec-stat">
                <div class="ld-ec-stat-label">Base</div>
                <div class="ld-ec-stat-value">{{ fmt(todayEarnings * 0.82, { decimals: 0 }) }}</div>
              </div>
              <div class="ld-ec-sep" />
              <div class="ld-ec-stat">
                <div class="ld-ec-stat-label">Bonuses</div>
                <div class="ld-ec-stat-value" style="color:#4ade80">{{ fmt(totalBonuses, { decimals: 0 }) }}</div>
              </div>
              <div class="ld-ec-sep" />
              <div class="ld-ec-stat">
                <div class="ld-ec-stat-label">Completed</div>
                <div class="ld-ec-stat-value">{{ completedToday.length }}</div>
              </div>
            </div>
            <div class="ld-ec-actions">
              <button class="ld-ec-btn" @click="router.push('/logistics/earnings')">
                <AppIcon name="send" :size="15" /> Withdraw
              </button>
              <button class="ld-ec-btn-ghost" @click="router.push('/logistics/earnings')">
                <AppIcon name="receipt" :size="15" /> Statement
              </button>
            </div>
          </div>
        </div>

        <!-- Pending jobs alert -->
        <div v-if="assignedJobs.length > 0" class="ld-pending-card">
          <div class="ld-pending-icon">
            <AppIcon name="bell" :size="20" />
          </div>
          <div class="ld-pending-body">
            <div class="ld-pending-title">{{ assignedJobs.length }} job{{ assignedJobs.length > 1 ? 's' : '' }} waiting</div>
            <div class="ld-pending-sub">Accept to start earning</div>
          </div>
          <button class="btn btn-primary btn-sm" @click="router.push('/logistics/jobs')">
            Accept
          </button>
        </div>

      </div>
    </div>

    <!-- ═══ RECENT TRANSACTIONS ═══ -->
    <div class="ld-section-card" style="margin-top:var(--gap)">
      <div class="ld-section-head">
        <div>
          <h3 class="ld-section-title">Recent Earnings</h3>
          <p class="ld-section-sub">Latest delivery income</p>
        </div>
        <button class="link" @click="router.push('/logistics/earnings')">View all →</button>
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th>Order</th>
            <th>Status</th>
            <th class="right">Earnings</th>
            <th class="right">Bonus</th>
            <th class="right">Fee</th>
            <th class="right">Net</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in recentTxns" :key="t.id">
            <td>
              <span class="ld-order-ref">#{{ t.order }}</span>
            </td>
            <td><AppBadge :status="t.status" /></td>
            <td class="right" style="font-weight:700;color:#15803d">+{{ fmt(t.earnings) }}</td>
            <td class="right" style="color:#F59E0B;font-weight:600">—</td>
            <td class="right cell-mut">—</td>
            <td class="right" style="font-family:var(--font-head);font-weight:800;font-size:14px">
              {{ fmt(t.earnings) }}
            </td>
            <td class="cell-mut">{{ t.date }}</td>
          </tr>
          <tr v-if="!recentTxns.length"><td colspan="7" style="text-align:center;color:var(--muted);padding:24px">No earnings yet</td></tr>
        </tbody>
      </table>
    </div>

  </div>
</template>

<style scoped>
/* ── Command bar ──────────────────────────────────────────── */
.ld-command-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  background: var(--navy); border-radius: var(--r-lg); padding: 20px 24px;
  margin-bottom: var(--gap); flex-wrap: wrap; position: relative; overflow: hidden;
}
.ld-command-bar::before {
  content: ''; position: absolute; top: -50px; right: -50px; width: 200px; height: 200px;
  border-radius: 50%; background: radial-gradient(circle, rgba(22,163,74,.12), transparent 70%);
  pointer-events: none;
}
.ld-cb-left { display: flex; align-items: center; gap: 14px; }
.ld-cb-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.ld-live-pill {
  display: inline-flex; align-items: center; gap: 6px;
  background: rgba(239,68,68,.15); border: 1px solid rgba(239,68,68,.3);
  color: #f87171; font-size: 11px; font-weight: 800; letter-spacing: .12em;
  padding: 5px 10px; border-radius: 8px; white-space: nowrap;
}
.ld-live-dot { width: 6px; height: 6px; border-radius: 50%; background: #ef4444; animation: livePulse 1s infinite; }
@keyframes livePulse { 0%,100%{opacity:1}50%{opacity:.3} }

.ld-cb-title { font-size: 20px; font-weight: 800; color: #fff; margin: 0 0 3px; letter-spacing: -.02em; }
.ld-cb-sub   { font-size: 12.5px; color: rgba(255,255,255,.4); margin: 0; }

.ld-alert-pill {
  display: inline-flex; align-items: center; gap: 5px; border-radius: 8px;
  font-size: 12px; font-weight: 700; padding: 6px 12px; border: 1.5px solid; cursor: pointer;
  transition: all var(--t-fast);
}
.ld-alert-pill.urgent   { background: rgba(245,158,11,.12); color: #F59E0B; border-color: rgba(245,158,11,.3); }
.ld-alert-pill.failed   { background: rgba(239,68,68,.12);  color: #ef4444; border-color: rgba(239,68,68,.3); }
.ld-alert-pill.disputed { background: rgba(139,92,246,.12); color: #8b5cf6; border-color: rgba(139,92,246,.3); }
.ld-alert-pill:hover { opacity: .8; }

/* ── KPI Grid ─────────────────────────────────────────────── */
.ld-kpi-grid {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: var(--gap);
}
.ld-kpi-card {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg);
  padding: 18px 20px; box-shadow: var(--shadow-sm); transition: all var(--t-base);
}
.ld-kpi-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.ld-kpi-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.ld-kpi-icon { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; }
.ld-kpi-delta {
  display: inline-flex; align-items: center; gap: 3px;
  font-size: 11px; font-weight: 700; padding: 3px 7px; border-radius: 20px;
}
.ld-kpi-value { font-family: var(--font-head); font-size: 24px; font-weight: 900; color: var(--ink); letter-spacing: -.025em; margin-bottom: 3px; line-height: 1; }
.ld-kpi-label { font-size: 13px; font-weight: 600; color: var(--ink-2); margin-bottom: 2px; }
.ld-kpi-sub   { font-size: 11.5px; color: var(--muted); }

/* ── Main grid ────────────────────────────────────────────── */
.ld-main-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: var(--gap); align-items: start; }
.ld-right-col { display: flex; flex-direction: column; gap: var(--gap); }

/* ── Section cards ────────────────────────────────────────── */
.ld-section-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--r-lg); overflow: hidden; box-shadow: var(--shadow-sm);
}
.ld-section-head {
  display: flex; align-items: flex-start; justify-content: space-between;
  padding: 18px 20px 14px; gap: 12px;
}
.ld-section-title { font-size: 15px; font-weight: 700; color: var(--ink); margin: 0 0 3px; }
.ld-section-sub   { font-size: 12px; color: var(--muted); margin: 0; }

/* ── Job cards ────────────────────────────────────────────── */
.ld-job-list { display: flex; flex-direction: column; gap: 0; }
.ld-job-card {
  display: flex; align-items: center; gap: 12px; padding: 14px 20px;
  border-bottom: 1px solid var(--border-3); cursor: pointer;
  transition: background var(--t-fast);
}
.ld-job-card:last-child { border-bottom: none; }
.ld-job-card:hover { background: var(--surface-2); }

.ld-job-icon { width: 44px; height: 44px; border-radius: 13px; display: grid; place-items: center; flex: 0 0 44px; }
.ld-job-body { flex: 1; min-width: 0; }
.ld-job-top  { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap; }
.ld-job-name { font-size: 14px; font-weight: 700; color: var(--ink); }
.ld-job-status { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 20px; }
.ld-job-route {
  display: flex; align-items: center; gap: 4px;
  font-size: 12px; color: var(--muted); margin-bottom: 5px; flex-wrap: wrap;
}
.ld-job-meta {
  display: flex; align-items: center; gap: 12px; font-size: 11.5px; color: var(--muted);
}
.ld-job-meta span { display: flex; align-items: center; gap: 4px; }
.ld-urgent-tag {
  display: inline-flex; align-items: center; gap: 3px;
  background: #fef9c3; color: #92400e; font-size: 10px; font-weight: 800;
  padding: 2px 6px; border-radius: 5px; letter-spacing: .04em;
}
.ld-job-amount { font-family: var(--font-head); font-size: 15px; font-weight: 800; color: var(--accent); white-space: nowrap; }

/* ── Earnings card ────────────────────────────────────────── */
.ld-earnings-card {
  border-radius: var(--r-lg); overflow: hidden; position: relative;
  background: linear-gradient(140deg, #071c0e 0%, #0a3d1a 30%, #0f5c2d 65%, #16A34A 100%);
}
.ld-ec-bg {
  position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse at 80% 20%, rgba(74,222,128,.15), transparent 60%);
}
.ld-ec-inner { position: relative; z-index: 1; padding: 22px 24px; }
.ld-ec-label { font-size: 11.5px; color: rgba(255,255,255,.5); text-transform: uppercase; letter-spacing: .08em; font-weight: 600; margin-bottom: 6px; }
.ld-ec-amount { font-family: var(--font-head); font-size: 36px; font-weight: 900; color: #fff; letter-spacing: -.03em; margin-bottom: 16px; line-height: 1; }
.ld-ec-row { display: flex; align-items: center; gap: 0; margin-bottom: 18px; }
.ld-ec-stat { flex: 1; }
.ld-ec-stat-label { font-size: 11px; color: rgba(255,255,255,.45); margin-bottom: 3px; }
.ld-ec-stat-value { font-size: 15px; font-weight: 700; color: rgba(255,255,255,.9); }
.ld-ec-sep { width: 1px; height: 32px; background: rgba(255,255,255,.12); margin: 0 14px; }
.ld-ec-actions { display: flex; gap: 10px; }
.ld-ec-btn {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 7px;
  background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.2);
  color: #fff; font-weight: 700; font-size: 13.5px; padding: 10px;
  border-radius: var(--r-sm); cursor: pointer; transition: all var(--t-fast);
}
.ld-ec-btn:hover { background: rgba(255,255,255,.22); }
.ld-ec-btn-ghost {
  display: flex; align-items: center; justify-content: center; gap: 7px;
  background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12);
  color: rgba(255,255,255,.7); font-weight: 600; font-size: 13px; padding: 10px 14px;
  border-radius: var(--r-sm); cursor: pointer; transition: all var(--t-fast);
}
.ld-ec-btn-ghost:hover { background: rgba(255,255,255,.12); }

/* ── Pending alert ────────────────────────────────────────── */
.ld-pending-card {
  display: flex; align-items: center; gap: 12px; padding: 14px 16px;
  background: #fef9c3; border: 1.5px solid #fcd34d; border-radius: var(--r);
}
.ld-pending-icon { width: 40px; height: 40px; border-radius: 12px; background: #fef3c7; color: #92400e; display: grid; place-items: center; flex: 0 0 40px; }
.ld-pending-body { flex: 1; }
.ld-pending-title { font-size: 14px; font-weight: 700; color: #78350f; }
.ld-pending-sub   { font-size: 12px; color: #92400e; margin-top: 2px; }

/* ── Leaderboard ──────────────────────────────────────────── */
.ld-leaderboard { padding: 0 0 8px; }
.ld-lb-row {
  display: flex; align-items: center; gap: 10px; padding: 10px 18px;
  border-bottom: 1px solid var(--border-3); transition: background var(--t-fast); cursor: pointer;
}
.ld-lb-row:last-child { border-bottom: none; }
.ld-lb-row:hover { background: var(--surface-2); }
.ld-lb-rank {
  width: 22px; height: 22px; border-radius: 8px; display: grid; place-items: center;
  font-size: 11px; font-weight: 800; flex: 0 0 22px;
}
.ld-lb-rank.gold   { background: #fef9c3; color: #92400e; }
.ld-lb-rank.silver { background: #f1f5f9; color: #64748b; }
.ld-lb-rank.bronze { background: #fff7ed; color: #c2410c; }
.ld-lb-av { width: 36px; height: 36px; border-radius: 50%; flex: 0 0 36px; }
.ld-lb-info { flex: 1; min-width: 0; }
.ld-lb-name { font-size: 13.5px; font-weight: 700; color: var(--ink); }
.ld-lb-meta { font-size: 11.5px; color: var(--muted); margin-top: 2px; display: flex; align-items: center; gap: 5px; }
.ld-lb-status-dot { width: 6px; height: 6px; border-radius: 50%; flex: 0 0 6px; }
.ld-lb-earnings { font-family: var(--font-head); font-size: 14px; font-weight: 800; color: var(--accent); white-space: nowrap; }

/* ── Order ref ────────────────────────────────────────────── */
.ld-order-ref { font-family: ui-monospace,'SF Mono',Menlo,monospace; font-size: 12px; background: var(--surface-3); color: var(--muted); padding: 3px 7px; border-radius: 6px; font-weight: 700; }

/* ── Responsive ───────────────────────────────────────────── */
@media (max-width: 1100px) {
  .ld-kpi-grid  { grid-template-columns: repeat(4, 1fr); }
  .ld-main-grid { grid-template-columns: 1fr; }
}
@media (max-width: 900px) {
  .ld-kpi-grid  { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 480px) {
  .ld-kpi-grid  { grid-template-columns: 1fr 1fr; }
  .ld-command-bar { padding: 16px; }
}
</style>
