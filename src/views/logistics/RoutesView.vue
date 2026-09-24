<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { routes } from '@/data/logistics'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import KintaMap, { type MapMarker } from '@/components/KintaMap.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const activeRoute = ref<string | null>(null)
const activeCount = computed(() => routes.filter(r => r.status === 'active').length)
const totalStops  = computed(() => routes.reduce((s, r) => s + r.stops, 0))
const totalEarnings = computed(() => routes.reduce((s, r) => s + r.earnings, 0))

function toggleRoute(id: string) {
  activeRoute.value = activeRoute.value === id ? null : id
}

function pct(r: typeof routes[0]) {
  return r.stops ? Math.round((r.stops_completed / r.stops) * 100) : 0
}

function etaColor(r: typeof routes[0]) {
  if (r.status === 'active' && pct(r) < 50) return 'var(--warning)'
  if (r.status === 'active') return 'var(--accent)'
  return 'var(--muted)'
}

function routeMarkers(r: typeof routes[0]): MapMarker[] {
  const markers: MapMarker[] = [
    { lng: r.startCoords[0], lat: r.startCoords[1], color: '#16a34a', popup: `<b>Start</b><br>${r.id}` },
    { lng: r.endCoords[0],   lat: r.endCoords[1],   color: '#ef4444', popup: `<b>End</b><br>${r.id}` },
  ]
  r.waypoints?.forEach((wp, i) => {
    markers.push({ lng: wp[0], lat: wp[1], color: '#3b82f6', popup: `Stop ${i + 1}` })
  })
  return markers
}

function routeCenter(r: typeof routes[0]): [number, number] {
  const lngs = [r.startCoords[0], r.endCoords[0], ...(r.waypoints ?? []).map(w => w[0])]
  const lats = [r.startCoords[1], r.endCoords[1], ...(r.waypoints ?? []).map(w => w[1])]
  return [
    lngs.reduce((a, b) => a + b, 0) / lngs.length,
    lats.reduce((a, b) => a + b, 0) / lats.length,
  ]
}
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="rv-header">
      <div>
        <h2 class="rv-title">Route Planner</h2>
        <p class="rv-sub">Optimised delivery routes for maximum efficiency</p>
      </div>
      <div class="center gap10">
        <button class="btn btn-ghost btn-sm"><AppIcon name="download" :size="14" /> Export</button>
        <button class="btn btn-primary"><AppIcon name="plus" :size="15" /> New route</button>
      </div>
    </div>

    <!-- Summary bar -->
    <div class="rv-summary">
      <div class="rv-summary-item">
        <div class="rv-si-icon" style="background:#dbeafe;color:#1d4ed8"><AppIcon name="map" :size="17" /></div>
        <div>
          <div class="rv-si-val">{{ routes.length }}</div>
          <div class="rv-si-lbl">Total Routes</div>
        </div>
      </div>
      <div class="rv-summary-sep" />
      <div class="rv-summary-item">
        <div class="rv-si-icon" style="background:#dcfce7;color:#15803d"><AppIcon name="zap" :size="17" /></div>
        <div>
          <div class="rv-si-val">{{ activeCount }}</div>
          <div class="rv-si-lbl">Active Now</div>
        </div>
      </div>
      <div class="rv-summary-sep" />
      <div class="rv-summary-item">
        <div class="rv-si-icon" style="background:#fef9c3;color:#92400e"><AppIcon name="truck" :size="17" /></div>
        <div>
          <div class="rv-si-val">{{ totalStops }}</div>
          <div class="rv-si-lbl">Total Stops</div>
        </div>
      </div>
      <div class="rv-summary-sep" />
      <div class="rv-summary-item">
        <div class="rv-si-icon" style="background:#dcfce7;color:#15803d"><AppIcon name="dollar" :size="17" /></div>
        <div>
          <div class="rv-si-val">{{ fmt(totalEarnings, { decimals: 0 }) }}</div>
          <div class="rv-si-lbl">Total Earnings</div>
        </div>
      </div>
    </div>

    <!-- Route cards -->
    <div class="col" style="gap:var(--gap)">
      <div
        v-for="r in routes"
        :key="r.id"
        class="rv-card"
        :class="r.status === 'active' ? 'rv-card--active' : ''"
      >
        <!-- Card header -->
        <div class="rv-card-header">
          <div class="rv-card-id-section">
            <div class="rv-route-icon" :style="{ background: r.status === 'active' ? '#dcfce7' : '#f1f5f9', color: r.status === 'active' ? '#15803d' : '#64748b' }">
              <AppIcon name="map" :size="20" />
            </div>
            <div>
              <div class="rv-route-id">{{ r.id }}</div>
              <div class="rv-route-meta">
                <span><AppIcon name="truck" :size="12" />{{ r.stops }} stops</span>
                <span><AppIcon name="map" :size="12" />{{ r.distance }}</span>
                <span :style="{ color: etaColor(r) }"><AppIcon name="clock" :size="12" />{{ r.eta }}</span>
              </div>
            </div>
          </div>
          <div class="rv-card-right">
            <AppBadge :status="r.status" />
            <div class="rv-earnings">{{ fmt(r.earnings, { decimals: 0 }) }}</div>
            <div class="rv-earnings-lbl">today</div>
          </div>
        </div>

        <!-- Progress -->
        <div class="rv-progress-section">
          <div class="rv-progress-header">
            <span class="rv-progress-label">Route progress</span>
            <span class="rv-progress-count">{{ r.stops_completed }} / {{ r.stops }} stops complete</span>
            <span class="rv-progress-pct" :style="{ color: r.status === 'active' ? 'var(--accent)' : 'var(--muted)' }">{{ pct(r) }}%</span>
          </div>
          <div class="rv-progress-bar">
            <div
              class="rv-progress-fill"
              :style="{
                width: `${pct(r)}%`,
                background: pct(r) >= 75 ? 'var(--accent)' : pct(r) >= 40 ? '#F59E0B' : '#3B82F6'
              }"
            />
          </div>

          <!-- Stop markers -->
          <div class="rv-stop-markers">
            <div
              v-for="i in r.stops"
              :key="i"
              class="rv-stop-marker"
              :class="i <= r.stops_completed ? 'done' : i === r.stops_completed + 1 ? 'next' : ''"
              :title="`Stop ${i}`"
            />
          </div>
        </div>

        <!-- Orders in route -->
        <div class="rv-orders-row">
          <div class="rv-orders-label">Orders:</div>
          <div class="rv-orders-list">
            <span v-for="o in r.orders" :key="o" class="rv-order-chip">
              <AppIcon name="box" :size="11" />
              {{ o }}
            </span>
          </div>
        </div>

        <!-- Live map -->
        <div class="rv-map">
          <KintaMap
            :markers="routeMarkers(r)"
            :center="routeCenter(r)"
            :zoom="11"
            height="180px"
            style="border-radius:var(--r)"
          />
          <div class="rv-map-legend">
            <span class="rv-legend-dot" style="background:#16a34a" /> Start
            <span class="rv-legend-dot" style="background:#3b82f6;margin-left:10px" /> Stop
            <span class="rv-legend-dot" style="background:#ef4444;margin-left:10px" /> End
          </div>
        </div>

        <!-- Actions -->
        <div class="rv-card-footer">
          <div class="center gap8" style="font-size:12.5px;color:var(--muted)">
            <AppIcon name="shield" :size="14" style="color:var(--accent)" />
            All orders escrow protected
          </div>
          <div class="center gap8">
            <button class="btn btn-ghost btn-sm">
              <AppIcon name="send" :size="13" /> Share
            </button>
            <button v-if="r.status === 'active'" class="btn btn-primary btn-sm">
              <AppIcon name="map" :size="13" /> Continue route
            </button>
            <button v-else class="btn btn-primary btn-sm">
              <AppIcon name="zap" :size="13" /> Start route
            </button>
          </div>
        </div>

      </div>
    </div>

  </div>
</template>

<style scoped>
.rv-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: var(--gap); flex-wrap: wrap; }
.rv-title  { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
.rv-sub    { font-size: 13.5px; color: var(--muted); margin: 0; }
.gap10 { gap: 10px; }

/* Summary bar */
.rv-summary {
  display: flex; align-items: center; background: var(--surface);
  border: 1px solid var(--border); border-radius: var(--r-lg);
  margin-bottom: var(--gap); box-shadow: var(--shadow-sm); padding: 0;
}
.rv-summary-item { display: flex; align-items: center; gap: 12px; padding: 18px 24px; flex: 1; }
.rv-summary-sep  { width: 1px; height: 40px; background: var(--border-3); flex: 0 0 1px; }
.rv-si-icon { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; flex: 0 0 38px; }
.rv-si-val  { font-family: var(--font-head); font-size: 20px; font-weight: 900; color: var(--ink); letter-spacing: -.02em; }
.rv-si-lbl  { font-size: 12px; color: var(--muted); margin-top: 1px; }

/* Route card */
.rv-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--r-xl); overflow: hidden; box-shadow: var(--shadow-sm);
  transition: box-shadow var(--t-base);
}
.rv-card--active { border-color: rgba(22,163,74,.25); box-shadow: var(--shadow-sm), 0 0 0 1px rgba(22,163,74,.1); }
.rv-card:hover { box-shadow: var(--shadow-md); }

/* Card header */
.rv-card-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 24px; gap: 16px; flex-wrap: wrap;
}
.rv-card-id-section { display: flex; align-items: center; gap: 14px; }
.rv-route-icon { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; flex: 0 0 48px; }
.rv-route-id   { font-size: 17px; font-weight: 800; color: var(--ink); margin-bottom: 6px; }
.rv-route-meta { display: flex; align-items: center; gap: 14px; font-size: 12.5px; color: var(--muted); }
.rv-route-meta span { display: flex; align-items: center; gap: 4px; font-weight: 500; }
.rv-card-right { text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.rv-earnings   { font-family: var(--font-head); font-size: 20px; font-weight: 900; color: var(--accent); margin-top: 6px; }
.rv-earnings-lbl { font-size: 11.5px; color: var(--muted); }

/* Progress */
.rv-progress-section { padding: 16px 24px; background: var(--surface-2); border-top: 1px solid var(--border-3); border-bottom: 1px solid var(--border-3); }
.rv-progress-header  { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 13px; }
.rv-progress-label   { font-weight: 600; color: var(--muted); flex: 1; }
.rv-progress-count   { color: var(--ink-2); font-weight: 700; }
.rv-progress-pct     { font-weight: 800; font-size: 14px; }
.rv-progress-bar     { height: 8px; background: var(--border); border-radius: 10px; overflow: hidden; margin-bottom: 10px; }
.rv-progress-fill    { height: 100%; border-radius: 10px; transition: width .6s ease; }

.rv-stop-markers { display: flex; gap: 4px; flex-wrap: nowrap; overflow: hidden; }
.rv-stop-marker  { width: 10px; height: 10px; border-radius: 50%; background: var(--border); flex: 0 0 10px; transition: background var(--t-base); }
.rv-stop-marker.done { background: var(--accent); }
.rv-stop-marker.next { background: #F59E0B; animation: markerPulse 1.5s infinite; }
@keyframes markerPulse { 0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(1.3)} }

/* Orders */
.rv-orders-row  { display: flex; align-items: center; gap: 10px; padding: 14px 24px; flex-wrap: wrap; }
.rv-orders-label { font-size: 13px; font-weight: 600; color: var(--muted); white-space: nowrap; }
.rv-orders-list { display: flex; gap: 6px; flex-wrap: wrap; }
.rv-order-chip  { display: inline-flex; align-items: center; gap: 4px; background: var(--surface-3); border: 1px solid var(--border); color: var(--ink-2); font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 20px; }

/* Map */
.rv-map {
  margin: 0 24px 16px; border: 1px solid var(--border); border-radius: var(--r);
  overflow: hidden; position: relative;
}
.rv-map-legend {
  position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 5px;
  font-size: 12px; font-weight: 600; color: var(--ink);
  background: rgba(255,255,255,.92); padding: 5px 14px; border-radius: 20px;
  backdrop-filter: blur(6px); white-space: nowrap; pointer-events: none;
  box-shadow: 0 2px 8px rgba(0,0,0,.1);
}
.rv-legend-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; flex: 0 0 9px; }

/* Footer */
.rv-card-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px 24px; border-top: 1px solid var(--border-3); flex-wrap: wrap; gap: 10px; }

@media (max-width: 760px) {
  .rv-summary    { flex-wrap: wrap; }
  .rv-summary-item { flex: 0 0 calc(50% - 1px); }
  .rv-card-header { padding: 16px; }
  .rv-progress-section, .rv-orders-row, .rv-card-footer { padding-left: 16px; padding-right: 16px; }
  .rv-map { margin: 0 16px 14px; }
}
</style>
