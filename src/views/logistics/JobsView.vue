<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { logisticsService } from '@/services/logistics'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const searchQ = ref('')
const raw = ref<any[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)

const kanbanCols = [
  { key: 'available', label: 'Available', color: '#64748B', bg: '#f1f5f9' },
  { key: 'accepted', label: 'Accepted', color: '#3B82F6', bg: '#eff6ff' },
  { key: 'picked_up', label: 'Picked Up', color: '#F59E0B', bg: '#fef9c3' },
  { key: 'in_transit', label: 'In Transit', color: '#16A34A', bg: '#dcfce7' },
  { key: 'delivered', label: 'Delivered', color: '#22C55E', bg: '#dcfce7' },
  { key: 'failed', label: 'Failed', color: '#EF4444', bg: '#fef2f2' },
]

const STATUS_MAP: Record<string, string> = {
  AVAILABLE: 'available', ASSIGNED: 'accepted', ACCEPTED: 'accepted',
  PICKED_UP: 'picked_up', IN_TRANSIT: 'in_transit', DELIVERED: 'delivered',
  FAILED: 'failed', CANCELLED: 'failed', DISPUTED: 'in_transit',
}
const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }
function addr(s: any) { try { const o = typeof s === 'string' ? JSON.parse(s) : s; return o?.city || o?.line1 || '—' } catch { return '—' } }

const jobs = computed(() =>
  raw.value.map((j) => ({
    jobId: j.id,
    rawStatus: j.status,
    id: (j.shipment?.order?.orderNumber || j.id).slice(-8),
    item: `Order #${(j.shipment?.order?.orderNumber || j.id).slice(-6)}`,
    from: addr(j.shipment?.pickupAddress),
    to: addr(j.shipment?.deliveryAddress),
    distance: j.distance ? `${j.distance} km` : '—',
    priority: (j.priority || 'NORMAL').toLowerCase(),
    status: STATUS_MAP[j.status] || 'available',
    amount: Number(j.earnAmount || 0),
    tint: tintFor(j.id),
  })),
)

const filtered = computed(() => {
  if (!searchQ.value) return jobs.value
  const q = searchQ.value.toLowerCase()
  return jobs.value.filter((j) => j.item.toLowerCase().includes(q) || j.id.toLowerCase().includes(q))
})
function jobsForCol(status: string) { return filtered.value.filter((j) => j.status === status) }
const statusCounts = computed(() => {
  const c: Record<string, number> = {}
  kanbanCols.forEach((col) => { c[col.key] = filtered.value.filter((j) => j.status === col.key).length })
  return c
})

async function load() {
  loading.value = true
  try {
    const [avail, mine] = await Promise.all([
      logisticsService.availableJobs().catch(() => []),
      logisticsService.myJobs().catch(() => []),
    ])
    // De-dupe (an available job could also appear if just accepted)
    const map = new Map<string, any>()
    for (const j of [...(mine || []), ...(avail || [])]) map.set(j.id, j)
    raw.value = Array.from(map.values())
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function act(jobId: string, action: 'accept' | 'pickup' | 'deliver') {
  busy.value = jobId
  try {
    if (action === 'accept') await logisticsService.accept(jobId)
    else if (action === 'pickup') await logisticsService.pickup(jobId)
    else await logisticsService.deliver(jobId)
    toast.success(`Job ${action === 'deliver' ? 'delivered — escrow released' : action + 'ed'}`)
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="view-anim">
    <div class="jv-toolbar">
      <div class="jv-toolbar-left">
        <div class="search">
          <AppIcon name="search" :size="16" />
          <input v-model="searchQ" placeholder="Search jobs, order IDs…" style="width:260px" />
        </div>
      </div>
      <div class="jv-toolbar-right">
        <button class="btn btn-ghost btn-sm" @click="load"><AppIcon name="refresh" :size="14" /> Refresh</button>
      </div>
    </div>

    <div class="jv-summary-bar">
      <div v-for="col in kanbanCols" :key="col.key" class="jv-summary-item">
        <span class="jv-summary-dot" :style="{ background: col.color }" />
        <span class="jv-summary-label">{{ col.label }}</span>
        <span class="jv-summary-count" :style="{ background: col.bg, color: col.color }">{{ statusCounts[col.key] }}</span>
      </div>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading jobs…</div>

    <div v-else class="jv-kanban">
      <div v-for="col in kanbanCols" :key="col.key" class="jv-kanban-col">
        <div class="jv-col-head" :style="{ borderTopColor: col.color }">
          <div class="jv-col-title"><span class="jv-col-dot" :style="{ background: col.color }" />{{ col.label }}</div>
          <span class="jv-col-count" :style="{ background: col.bg, color: col.color }">{{ statusCounts[col.key] }}</span>
        </div>
        <div class="jv-col-body">
          <div v-for="j in jobsForCol(col.key)" :key="j.jobId" class="jv-card">
            <div class="jv-card-header">
              <div class="jv-card-icon" :style="{ background: 'var(--surface-3)', color: 'var(--ink-2)' }"><AppIcon name="truck" :size="16" /></div>
              <div class="jv-card-ref">#{{ j.id }}</div>
            </div>
            <div class="jv-card-name">{{ j.item }}</div>
            <div class="jv-card-route">
              <span class="jv-route-from">{{ j.from }}</span>
              <AppIcon name="chevR" :size="12" style="color:var(--muted-2)" />
              <span class="jv-route-to">{{ j.to }}</span>
            </div>
            <div class="jv-card-meta"><span><AppIcon name="truck" :size="12" />{{ j.distance }}</span></div>
            <div class="jv-card-footer">
              <span class="jv-card-amount">{{ fmt(j.amount) }}</span>
            </div>
            <div style="margin-top:8px">
              <button v-if="j.rawStatus === 'AVAILABLE'" class="btn btn-primary btn-sm" style="width:100%;justify-content:center" :disabled="busy === j.jobId" @click="act(j.jobId, 'accept')">Accept</button>
              <button v-else-if="['ASSIGNED','ACCEPTED'].includes(j.rawStatus)" class="btn btn-primary btn-sm" style="width:100%;justify-content:center" :disabled="busy === j.jobId" @click="act(j.jobId, 'pickup')">Confirm pickup</button>
              <button v-else-if="['PICKED_UP','IN_TRANSIT'].includes(j.rawStatus)" class="btn btn-primary btn-sm" style="width:100%;justify-content:center" :disabled="busy === j.jobId" @click="act(j.jobId, 'deliver')">Mark delivered</button>
            </div>
          </div>
          <div v-if="jobsForCol(col.key).length === 0" class="jv-col-empty">
            <AppIcon name="box" :size="20" />
            <span>No {{ col.label.toLowerCase() }} jobs</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.jv-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.jv-toolbar-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.jv-toolbar-right { display: flex; align-items: center; gap: 10px; }
.jv-summary-bar { display: flex; align-items: center; gap: 6px; margin-bottom: var(--gap); flex-wrap: wrap; }
.jv-summary-item { display: flex; align-items: center; gap: 6px; padding: 6px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 30px; }
.jv-summary-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 7px; }
.jv-summary-label { font-size: 12.5px; font-weight: 600; color: var(--ink-2); }
.jv-summary-count { font-size: 11.5px; font-weight: 800; padding: 2px 7px; border-radius: 20px; min-width: 20px; text-align: center; }
.jv-kanban { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; align-items: start; min-height: 600px; }
.jv-kanban-col { background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; }
.jv-col-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 13px; border-bottom: 1px solid var(--border-3); border-top: 3px solid transparent; }
.jv-col-title { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 700; color: var(--ink); text-transform: uppercase; letter-spacing: .04em; }
.jv-col-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 7px; }
.jv-col-count { font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 20px; }
.jv-col-body { padding: 10px; display: flex; flex-direction: column; gap: 8px; max-height: 620px; overflow-y: auto; }
.jv-card { background: var(--surface); border: 1px solid var(--border-3); border-radius: var(--r); padding: 13px; }
.jv-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.jv-card-icon { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; }
.jv-card-ref { font-family: ui-monospace,'SF Mono',monospace; font-size: 10.5px; color: var(--muted); font-weight: 700; background: var(--surface-3); padding: 2px 6px; border-radius: 5px; }
.jv-card-name { font-size: 13px; font-weight: 700; color: var(--ink); margin-bottom: 7px; line-height: 1.3; }
.jv-card-route { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--muted); margin-bottom: 6px; }
.jv-route-from, .jv-route-to { font-weight: 600; color: var(--ink-2); }
.jv-card-meta { display: flex; gap: 10px; font-size: 11px; color: var(--muted); margin-bottom: 9px; }
.jv-card-meta span { display: flex; align-items: center; gap: 3px; }
.jv-card-footer { display: flex; align-items: center; justify-content: space-between; padding-top: 9px; border-top: 1px solid var(--border-3); }
.jv-card-amount { font-family: var(--font-head); font-size: 13px; font-weight: 800; color: var(--accent); }
.jv-col-empty { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 28px 16px; color: var(--muted-2); font-size: 12px; font-weight: 600; text-align: center; }
@media (max-width: 1200px) { .jv-kanban { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 800px) { .jv-kanban { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 500px) { .jv-kanban { grid-template-columns: 1fr; } }
</style>
