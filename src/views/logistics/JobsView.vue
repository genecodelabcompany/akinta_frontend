<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenJobDetailKey } from '@/composables/logisticsKeys'
import { deliveryJobs, TINTS } from '@/data/logistics'
import AppIcon from '@/components/AppIcon.vue'
import type { DeliveryJob } from '@/data/logistics'

const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const openJob   = inject(OpenJobDetailKey)!

const view       = ref<'kanban' | 'table'>('kanban')
const searchQ    = ref('')
const filterPrio = ref('all')

/* ── Kanban columns ────────────────────────────────────────── */
const kanbanCols = [
  { key: 'assigned',   label: 'Assigned',   color: '#64748B', bg: '#f1f5f9' },
  { key: 'accepted',   label: 'Accepted',   color: '#3B82F6', bg: '#eff6ff' },
  { key: 'picked_up',  label: 'Picked Up',  color: '#F59E0B', bg: '#fef9c3' },
  { key: 'in_transit', label: 'In Transit', color: '#16A34A', bg: '#dcfce7' },
  { key: 'delivered',  label: 'Delivered',  color: '#22C55E', bg: '#dcfce7' },
  { key: 'failed',     label: 'Failed',     color: '#EF4444', bg: '#fef2f2' },
]

const filtered = computed(() => {
  let list = deliveryJobs
  if (searchQ.value)        list = list.filter(j =>
    j.item.toLowerCase().includes(searchQ.value.toLowerCase()) ||
    j.id.toLowerCase().includes(searchQ.value.toLowerCase()) ||
    j.buyer.toLowerCase().includes(searchQ.value.toLowerCase())
  )
  if (filterPrio.value !== 'all') list = list.filter(j => j.priority === filterPrio.value)
  return list
})

function jobsForCol(status: string) {
  return filtered.value.filter(j => j.status === status)
}

const statusCounts = computed(() => {
  const c: Record<string, number> = {}
  kanbanCols.forEach(col => { c[col.key] = filtered.value.filter(j => j.status === col.key).length })
  return c
})

const priorityColor: Record<string, string> = {
  urgent: '#fef9c3',
  normal: 'transparent',
}
const priorityTextColor: Record<string, string> = {
  urgent: '#92400e',
  normal: 'transparent',
}
</script>

<template>
  <div class="view-anim">

    <!-- Toolbar -->
    <div class="jv-toolbar">
      <div class="jv-toolbar-left">
        <div class="search">
          <AppIcon name="search" :size="16" />
          <input v-model="searchQ" placeholder="Search jobs, order IDs, customers…" style="width:260px" />
        </div>
        <div class="seg">
          <button :class="filterPrio === 'all' ? 'on' : ''" @click="filterPrio = 'all'">All</button>
          <button :class="filterPrio === 'urgent' ? 'on' : ''" @click="filterPrio = 'urgent'">
            <AppIcon name="zap" :size="13" /> Urgent
          </button>
          <button :class="filterPrio === 'normal' ? 'on' : ''" @click="filterPrio = 'normal'">Normal</button>
        </div>
      </div>
      <div class="jv-toolbar-right">
        <div class="jv-view-toggle">
          <button :class="['jv-view-btn', view === 'kanban' ? 'on' : '']" @click="view = 'kanban'">
            <AppIcon name="grid" :size="15" /> Kanban
          </button>
          <button :class="['jv-view-btn', view === 'table' ? 'on' : '']" @click="view = 'table'">
            <AppIcon name="layers" :size="15" /> Table
          </button>
        </div>
        <button class="btn btn-primary btn-sm"><AppIcon name="download" :size="14" /> Export</button>
      </div>
    </div>

    <!-- Summary bar -->
    <div class="jv-summary-bar">
      <div
        v-for="col in kanbanCols"
        :key="col.key"
        class="jv-summary-item"
      >
        <span class="jv-summary-dot" :style="{ background: col.color }" />
        <span class="jv-summary-label">{{ col.label }}</span>
        <span class="jv-summary-count" :style="{ background: col.bg, color: col.color }">{{ statusCounts[col.key] }}</span>
      </div>
    </div>

    <!-- ═══ KANBAN VIEW ═══ -->
    <div v-if="view === 'kanban'" class="jv-kanban">
      <div
        v-for="col in kanbanCols"
        :key="col.key"
        class="jv-kanban-col"
      >
        <!-- Column header -->
        <div class="jv-col-head" :style="{ borderTopColor: col.color }">
          <div class="jv-col-title">
            <span class="jv-col-dot" :style="{ background: col.color }" />
            {{ col.label }}
          </div>
          <span class="jv-col-count" :style="{ background: col.bg, color: col.color }">
            {{ statusCounts[col.key] }}
          </span>
        </div>

        <!-- Cards -->
        <div class="jv-col-body">
          <div
            v-for="j in jobsForCol(col.key)"
            :key="j.id"
            class="jv-card"
            @click="openJob(j as DeliveryJob)"
          >
            <!-- Urgent banner -->
            <div v-if="j.priority === 'urgent'" class="jv-card-urgent">
              <AppIcon name="zap" :size="11" /> URGENT
            </div>

            <!-- Card header -->
            <div class="jv-card-header">
              <div class="jv-card-icon" :style="{ background: TINTS[j.tint][0], color: TINTS[j.tint][1] }">
                <AppIcon :name="j.icon" :size="16" />
              </div>
              <div class="jv-card-ref">{{ j.id }}</div>
            </div>

            <!-- Item name -->
            <div class="jv-card-name">{{ j.item }}</div>

            <!-- Route -->
            <div class="jv-card-route">
              <span class="jv-route-from">{{ j.from.split(' ').slice(0, 2).join(' ') }}</span>
              <AppIcon name="chevR" :size="12" style="color:var(--muted-2)" />
              <span class="jv-route-to">{{ j.to.split(' ').slice(0, 2).join(' ') }}</span>
            </div>

            <!-- Meta row -->
            <div class="jv-card-meta">
              <span><AppIcon name="truck" :size="12" />{{ j.distance }}</span>
              <span><AppIcon name="clock" :size="12" />{{ j.eta === '—' ? 'Done' : j.eta }}</span>
            </div>

            <!-- Footer -->
            <div class="jv-card-footer">
              <span class="jv-card-buyer">{{ j.buyer.split(' ')[0] }}</span>
              <span class="jv-card-amount">{{ fmt.value(j.amount) }}</span>
            </div>
          </div>

          <!-- Empty column -->
          <div v-if="jobsForCol(col.key).length === 0" class="jv-col-empty">
            <AppIcon name="box" :size="20" />
            <span>No {{ col.label.toLowerCase() }} jobs</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ TABLE VIEW ═══ -->
    <div v-else class="card">
      <table class="tbl">
        <thead>
          <tr>
            <th>Job ID</th>
            <th>Item</th>
            <th>Route</th>
            <th>Customer</th>
            <th>Driver</th>
            <th>Distance</th>
            <th>ETA</th>
            <th>Priority</th>
            <th>Status</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="j in filtered"
            :key="j.id"
            @click="openJob(j as DeliveryJob)"
          >
            <td>
              <span class="jv-table-ref">{{ j.id }}</span>
            </td>
            <td>
              <div class="prod-cell">
                <div class="jv-table-ico" :style="{ background: TINTS[j.tint][0], color: TINTS[j.tint][1] }">
                  <AppIcon :name="j.icon" :size="14" />
                </div>
                <span class="cell-strong">{{ j.item }}</span>
              </div>
            </td>
            <td>
              <div style="font-size:13px">
                <div class="cell-strong">{{ j.from.split(' ').slice(0,2).join(' ') }}</div>
                <div class="cell-mut">→ {{ j.to.split(' ').slice(0,2).join(' ') }}</div>
              </div>
            </td>
            <td class="cell-strong">{{ j.buyer }}</td>
            <td class="cell-mut">{{ j.rider ?? '—' }}</td>
            <td class="cell-mut">{{ j.distance }}</td>
            <td class="cell-mut">{{ j.eta === '—' ? 'Done' : j.eta }}</td>
            <td>
              <span
                v-if="j.priority === 'urgent'"
                class="jv-prio-urgent"
              >
                <AppIcon name="zap" :size="11" /> Urgent
              </span>
              <span v-else class="cell-mut">Normal</span>
            </td>
            <td>
              <span
                class="badge no-dot"
                :style="{
                  background: kanbanCols.find(c => c.key === j.status)?.bg ?? '#f1f5f9',
                  color: kanbanCols.find(c => c.key === j.status)?.color ?? '#64748b',
                }"
              >{{ kanbanCols.find(c => c.key === j.status)?.label ?? j.status }}</span>
            </td>
            <td class="right" style="font-family:var(--font-head);font-weight:800;color:var(--accent)">
              {{ fmt.value(j.amount) }}
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="filtered.length === 0" class="empty">
        <div class="empty-icon"><AppIcon name="box" :size="26" /></div>
        <h4>No jobs found</h4>
        <p>Try adjusting your search or filter.</p>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 20px;border-top:1px solid var(--border-3)">
        <span class="cell-mut">{{ filtered.length }} jobs</span>
        <button class="btn btn-ghost btn-sm">Load more</button>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* Toolbar */
.jv-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.jv-toolbar-left  { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.jv-toolbar-right { display: flex; align-items: center; gap: 10px; }

.jv-view-toggle { display: flex; padding: 3px; background: var(--surface-3); border: 1px solid var(--border); border-radius: 10px; gap: 2px; }
.jv-view-btn { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 8px; border: none; background: none; font-weight: 600; font-size: 13px; color: var(--muted); cursor: pointer; transition: all var(--t-fast); }
.jv-view-btn.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-xs); }

/* Summary bar */
.jv-summary-bar { display: flex; align-items: center; gap: 6px; margin-bottom: var(--gap); flex-wrap: wrap; }
.jv-summary-item { display: flex; align-items: center; gap: 6px; padding: 6px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 30px; }
.jv-summary-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 7px; }
.jv-summary-label { font-size: 12.5px; font-weight: 600; color: var(--ink-2); }
.jv-summary-count { font-size: 11.5px; font-weight: 800; padding: 2px 7px; border-radius: 20px; min-width: 20px; text-align: center; }

/* Kanban */
.jv-kanban { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; align-items: start; min-height: 600px; }
.jv-kanban-col { background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; }
.jv-col-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 13px; border-bottom: 1px solid var(--border-3);
  border-top: 3px solid transparent;
}
.jv-col-title { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 700; color: var(--ink); text-transform: uppercase; letter-spacing: .04em; }
.jv-col-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 7px; }
.jv-col-count { font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 20px; }
.jv-col-body { padding: 10px; display: flex; flex-direction: column; gap: 8px; max-height: 580px; overflow-y: auto; }

/* Job card */
.jv-card {
  background: var(--surface); border: 1px solid var(--border-3); border-radius: var(--r);
  padding: 13px; cursor: pointer; transition: all var(--t-base);
}
.jv-card:hover { box-shadow: var(--shadow-md); border-color: var(--border); transform: translateY(-2px); }
.jv-card-urgent { display: flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 800; color: #92400e; background: #fef9c3; padding: 2px 7px; border-radius: 5px; width: fit-content; margin-bottom: 8px; letter-spacing: .05em; }
.jv-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.jv-card-icon { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; }
.jv-card-ref { font-family: ui-monospace,'SF Mono',monospace; font-size: 10.5px; color: var(--muted); font-weight: 700; background: var(--surface-3); padding: 2px 6px; border-radius: 5px; }
.jv-card-name { font-size: 13px; font-weight: 700; color: var(--ink); margin-bottom: 7px; line-height: 1.3; }
.jv-card-route { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--muted); margin-bottom: 6px; }
.jv-route-from, .jv-route-to { font-weight: 600; color: var(--ink-2); }
.jv-card-meta { display: flex; gap: 10px; font-size: 11px; color: var(--muted); margin-bottom: 9px; }
.jv-card-meta span { display: flex; align-items: center; gap: 3px; }
.jv-card-footer { display: flex; align-items: center; justify-content: space-between; padding-top: 9px; border-top: 1px solid var(--border-3); }
.jv-card-buyer { font-size: 11.5px; color: var(--muted); font-weight: 600; }
.jv-card-amount { font-family: var(--font-head); font-size: 13px; font-weight: 800; color: var(--accent); }

.jv-col-empty { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 28px 16px; color: var(--muted-2); font-size: 12px; font-weight: 600; text-align: center; }

/* Table */
.jv-table-ref { font-family: ui-monospace,'SF Mono',monospace; font-size: 12px; background: var(--surface-3); color: var(--muted); padding: 3px 7px; border-radius: 6px; font-weight: 700; }
.jv-table-ico { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex: 0 0 30px; }
.jv-prio-urgent { display: inline-flex; align-items: center; gap: 4px; background: #fef9c3; color: #92400e; font-size: 11.5px; font-weight: 700; padding: 3px 9px; border-radius: 20px; }

@media (max-width: 1200px) { .jv-kanban { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 800px)  { .jv-kanban { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 500px)  { .jv-kanban { grid-template-columns: 1fr; } }
</style>
