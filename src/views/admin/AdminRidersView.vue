<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type AdminRider } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import api from '@/services/api'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const riders = ref<AdminRider[]>([])

const filter = ref<'all' | 'approved' | 'pending' | 'suspended'>('all')
const search = ref('')

const filtered = computed(() => {
  let r = riders.value
  if (filter.value === 'approved') r = r.filter(x => x.user.isActive && x.isAvailable)
  else if (filter.value === 'pending') r = r.filter(x => !x.isAvailable)
  else if (filter.value === 'suspended') r = r.filter(x => !x.user.isActive)
  if (search.value) r = r.filter(x =>
    `${x.user.firstName} ${x.user.lastName}`.toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})

const stats = computed(() => ({
  total:     riders.value.length,
  online:    riders.value.filter(r => r.isAvailable && r.user.isActive).length,
  pending:   riders.value.filter(r => !r.isAvailable).length,
  payouts:   0,
}))


async function approve(r: AdminRider) {
  try {
    await api.patch(`/admin/riders/${r.id}/approve`)
    r.isAvailable = true
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to approve rider')
  }
}


async function suspend(r: AdminRider) {
  try {
    await api.patch(`/admin/riders/${r.id}/suspend`)
    r.user.isActive = false
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to suspend rider')
  }
}

async function reinstate(r: AdminRider) {
  try {
    await api.patch(`/admin/riders/${r.id}/reinstate`)
    r.user.isActive = true
    r.isAvailable = true
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to reinstate rider')
  }
}


async function load() {
  loading.value = true
  error.value = ''
  try {
    riders.value = await adminService.getRiders()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load riders'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const selected = ref<AdminRider | null>(null)

const BADGE: Record<string, string> = { approved: 'active', pending: 'Pending', suspended: 'Cancelled' }
const statusLabel: Record<string, string> = { approved: 'Approved', pending: 'Pending review', suspended: 'Suspended' }
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading riders…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load riders</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <PageHead title="Riders & Partners" sub="Manage your delivery fleet and approve new applications">
        <div class="center" style="gap:10px">
          <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
        </div>
      </PageHead>

      <!-- KPIs -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="users"  tint="blue"   label="Total riders"     :value="String(stats.total)"   delta="—"    :up="true" />
        <StatCard icon="truck"  tint="green"  label="Active"           :value="String(stats.online)"  delta="—"      :up="true" />
        <StatCard icon="clock"  tint="gold"   label="Pending review"   :value="String(stats.pending)" delta="awaiting approval" :up="false" />
        <StatCard icon="dollar" tint="violet" label="Today's payouts"  value="—"    delta="—"  :up="true" />
      </div>

      <!-- Filter + search -->
      <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
        <div class="center" style="gap:8px">
          <button v-for="f in ['all','approved','pending','suspended']" :key="f"
            :class="['btn btn-sm', filter === f ? 'btn-dark' : 'btn-ghost']"
            @click="filter = f as any"
          >
            {{ f.charAt(0).toUpperCase() + f.slice(1) }}
            <span v-if="f==='pending' && stats.pending > 0" style="background:#dc2626;color:#fff;border-radius:6px;padding:0 5px;font-size:10.5px;font-weight:700;margin-left:2px">{{ stats.pending }}</span>
          </button>
        </div>
        <div class="search" style="min-width:220px">
          <AppIcon name="search" :size="17" />
          <input v-model="search" placeholder="Search riders…" />
        </div>
      </div>

      <!-- Table -->
      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr>
              <th>Rider</th><th>Vehicle</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in filtered" :key="r.id" style="cursor:pointer" @click="selected = r">
              <td>
                <div class="prod-cell">
                  <div :style="{width:'36px',height:'36px',borderRadius:'50%',background:'var(--surface-3)',display:'grid',placeItems:'center',flex:'0 0 36px',fontWeight:700,fontSize:'14px',color:'var(--muted)'}">
                    {{ `${r.user.firstName} ${r.user.lastName}`.split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
                  </div>
                  <div>
                    <div class="cell-strong">{{ r.user.firstName }} {{ r.user.lastName }}</div>
                    <div class="cell-mut">{{ r.user.email }}</div>
                  </div>
                </div>
              </td>
              <td>{{ r.vehicleType || '—' }}</td>
              <td><AppBadge :status="r.isAvailable && r.user.isActive ? 'active' : !r.isAvailable ? 'pending' : 'suspended'" /></td>

              <td class="right" @click.stop>
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button v-if="!r.isAvailable" class="btn btn-primary btn-sm" @click="approve(r)">
                    <AppIcon name="check" :size="13" /> Approve
                  </button>
                  <button v-if="!r.user.isActive" class="btn btn-ghost btn-sm" @click="reinstate(r)">Reinstate</button>
                  <button v-if="r.isAvailable && r.user.isActive" class="icon-btn" style="width:34px;height:34px;color:#dc2626" title="Suspend" @click="suspend(r)">
                    <AppIcon name="x" :size="15" />
                  </button>
                </div>
              </td>

            </tr>
            <tr v-if="filtered.length === 0">
              <td colspan="4" style="text-align:center;padding:40px;color:var(--muted)">No riders match your filter.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ── Rider detail drawer ────────────────────────────────────────── -->
      <Teleport to="body">
        <div v-if="selected" class="drawer-scrim open" @click="selected = null" />
        <div v-if="selected" class="drawer open" style="width:380px">
          <div class="drawer-head">
            <h3>Rider profile</h3>
            <button class="icon-btn" @click="selected = null"><AppIcon name="x" /></button>
          </div>
          <div class="drawer-body" style="padding:24px">
            <div style="text-align:center;margin-bottom:24px">
              <div :style="{width:'80px',height:'80px',borderRadius:'50%',background:'var(--surface-3)',display:'grid',placeItems:'center',margin:'0 auto 12px',fontWeight:900,fontSize:'28px',color:'var(--muted)'}">
                {{ `${selected.user.firstName} ${selected.user.lastName}`.split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
              </div>
              <div style="font-size:18px;font-weight:800;color:var(--ink)">{{ selected.user.firstName }} {{ selected.user.lastName }}</div>
              <div style="font-size:13px;color:var(--muted);margin:4px 0 8px">{{ selected.vehicleType || 'No vehicle' }}</div>
              <AppBadge :status="selected.isAvailable && selected.user.isActive ? 'active' : !selected.isAvailable ? 'pending' : 'suspended'" />

            </div>

            <div style="display:flex;flex-direction:column;gap:10px">
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <span class="muted">Phone</span>
                <span class="cell-strong">{{ selected.user.phone || '—' }}</span>
              </div>
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <span class="muted">Email</span>
                <span class="cell-strong">{{ selected.user.email }}</span>
              </div>
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <span class="muted">Joined</span>
                <span class="cell-strong">{{ new Date(selected.createdAt).toLocaleDateString() }}</span>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;margin-top:24px">
              <button v-if="!selected.isAvailable" class="btn btn-primary" style="width:100%;justify-content:center" @click="approve(selected)">
                <AppIcon name="check" :size="15" /> Approve rider
              </button>
              <button v-if="!selected.user.isActive" class="btn btn-ghost" style="width:100%;justify-content:center" @click="reinstate(selected)">
                Reinstate
              </button>
              <button v-if="selected.isAvailable && selected.user.isActive" class="btn btn-ghost" style="width:100%;justify-content:center;color:#dc2626;border-color:#fecaca" @click="suspend(selected)">
                <AppIcon name="x" :size="15" /> Suspend rider
              </button>
              <button class="btn btn-ghost" style="width:100%;justify-content:center" @click="selected = null">Close</button>
            </div>

          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
