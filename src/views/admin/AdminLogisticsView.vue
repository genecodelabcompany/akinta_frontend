<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type LogisticsData } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const logistics = ref<LogisticsData[]>([])

const activeJobs   = computed(() => logistics.value.filter(j => j.status === 'active' || j.status === 'in_transit').length)
const pendingJobs  = computed(() => logistics.value.filter(j => j.status === 'pending').length)

async function load() {
  loading.value = true
  error.value = ''
  try {
    logistics.value = await adminService.getLogistics()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load logistics data'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading logistics data…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load logistics data</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Platform-wide delivery & logistics operations</p>
        <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
      </div>

      <!-- KPI row -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="truck"  tint="gold"   label="Active jobs"      :value="String(activeJobs)"    delta="platform-wide" :up="true" />
        <StatCard icon="users"  tint="blue"   label="Total shipments"  :value="String(logistics.length)"  delta="—"  :up="true" />
        <StatCard icon="box"    tint="violet" label="Pending jobs"     :value="String(pendingJobs)"   delta="awaiting accept" :up="true" />
        <StatCard icon="dollar" tint="green"  label="Rider payouts"    value="—" delta="—" :up="true" />
      </div>

      <!-- Shipments list -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Shipments</h3>
          <span class="muted" style="font-size:13px">{{ logistics.length }} total</span>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>ID</th><th>Status</th><th>Created</th></tr>
          </thead>
          <tbody>
            <tr v-for="l in logistics" :key="l.id">
              <td class="cell-strong">{{ l.id }}</td>
              <td><AppBadge :status="l.status" /></td>
              <td class="muted">{{ new Date(l.createdAt).toLocaleDateString() }}</td>
            </tr>
            <tr v-if="logistics.length === 0">
              <td colspan="3" style="text-align:center;padding:40px;color:var(--muted)">No shipments yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
