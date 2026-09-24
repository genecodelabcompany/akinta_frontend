<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { adminService, type AuditLog } from '@/services/admin'
import AppIcon from '@/components/AppIcon.vue'

const loading = ref(true)
const error   = ref('')

const logs = ref<AuditLog[]>([])

async function load() {
  loading.value = true
  error.value = ''
  try {
    logs.value = await adminService.getAuditLogs()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load audit logs'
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
      <p class="muted">Loading audit logs…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load audit logs</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ logs.length }} audit events</p>
        <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Action</th><th>Resource</th><th>Resource ID</th><th>User</th><th>Date</th></tr>
          </thead>
          <tbody>
            <tr v-for="l in logs" :key="l.id">
              <td><span class="badge no-dot" style="background:var(--surface-3);color:var(--ink);font-family:monospace">{{ l.action }}</span></td>
              <td>{{ l.resource }}</td>
              <td class="muted" style="font-family:monospace;font-size:12px">{{ l.resourceId }}</td>
              <td>{{ l.user ? `${l.user.firstName} ${l.user.lastName}` : 'System' }}</td>
              <td class="muted">{{ new Date(l.createdAt).toLocaleString() }}</td>
            </tr>
            <tr v-if="logs.length === 0">
              <td colspan="5" style="text-align:center;padding:40px;color:var(--muted)">No audit logs yet.</td>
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
