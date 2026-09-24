<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminService, type SupportTicket } from '@/services/admin'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import api from '@/services/api'

const loading = ref(true)
const error   = ref('')

const tickets = ref<SupportTicket[]>([])

const openTickets = computed(() => tickets.value.filter(t => t.status === 'open').length)

async function load() {
  loading.value = true
  error.value = ''
  try {
    tickets.value = await adminService.getTickets()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load tickets'
  } finally {
    loading.value = false
  }
}

async function close(t: SupportTicket) {
  try {
    await api.patch(`/admin/tickets/${t.id}/close`)
    t.status = 'closed'
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to close ticket')
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading support tickets…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load tickets</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ openTickets }} open tickets</p>
        <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Subject</th><th>User</th><th>Messages</th><th>Status</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="t in tickets" :key="t.id">
              <td class="cell-strong">{{ t.subject }}</td>
              <td>{{ t.user.firstName }} {{ t.user.lastName }}</td>
              <td>{{ t._count?.messages || 0 }}</td>
              <td><AppBadge :status="t.status" /></td>
              <td class="right">
                <button v-if="t.status !== 'closed'" class="btn btn-primary btn-sm" @click="close(t)">Close</button>
                <span v-else class="muted" style="font-size:12.5px">Closed</span>
              </td>
            </tr>
            <tr v-if="tickets.length === 0">
              <td colspan="5" style="text-align:center;padding:40px;color:var(--muted)">No support tickets.</td>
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
