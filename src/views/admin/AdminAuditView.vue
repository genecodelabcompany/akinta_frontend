<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'

const raw = ref<any[]>([])
const loading = ref(false)
const search = ref('')

const ACTION_TINT: Record<string, string> = {
  LOGIN: '#3B82F6', LOGOUT: '#64748B', CREATE: '#16A34A', UPDATE: '#F59E0B', DELETE: '#EF4444',
  ESCROW_RELEASE: '#16A34A', ESCROW_REFUND: '#8B5CF6', DISPUTE_RESOLVE: '#8B5CF6',
  ROLE_SWITCH: '#3B82F6', ADMIN_OVERRIDE: '#EF4444', SETTINGS_CHANGE: '#F59E0B',
}

const logs = computed(() =>
  raw.value.map((l) => ({
    action: l.action,
    color: ACTION_TINT[l.action] || '#64748B',
    resource: l.resource + (l.resourceId ? ` · ${String(l.resourceId).slice(-8)}` : ''),
    user: l.user ? `${l.user.firstName ?? ''} ${l.user.lastName ?? ''}`.trim() || l.user.email : 'System',
    ip: l.ipAddress || '—',
    when: new Date(l.createdAt).toLocaleString(),
  })),
)
const list = computed(() => {
  if (!search.value) return logs.value
  const q = search.value.toLowerCase()
  return logs.value.filter((l) => l.action.toLowerCase().includes(q) || l.resource.toLowerCase().includes(q) || l.user.toLowerCase().includes(q))
})

async function load() {
  loading.value = true
  try { raw.value = (await adminService.audit()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Immutable record of sensitive actions</p>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search action, resource, user…" /></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <StatCard icon="eye" tint="violet" label="Log entries" :value="String(logs.length)" delta="" :up="true" />
      <StatCard icon="shield" tint="green" label="Escrow actions" :value="String(logs.filter(l => l.action.startsWith('ESCROW')).length)" delta="" :up="true" />
      <StatCard icon="users" tint="blue" label="Logins" :value="String(logs.filter(l => l.action === 'LOGIN').length)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px;color:var(--muted)">No audit entries.</div>
    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Action</th><th>Resource</th><th>Actor</th><th>IP</th><th class="right">When</th></tr></thead>
        <tbody>
          <tr v-for="(l, i) in list" :key="i">
            <td><span class="badge no-dot" :style="{ background: l.color + '1a', color: l.color }">{{ l.action }}</span></td>
            <td class="muted" style="font-family:ui-monospace,monospace;font-size:12.5px">{{ l.resource }}</td>
            <td>{{ l.user }}</td>
            <td class="muted">{{ l.ip }}</td>
            <td class="right muted">{{ l.when }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
