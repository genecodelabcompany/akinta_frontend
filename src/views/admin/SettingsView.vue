<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { adminService, type SystemSetting } from '@/services/admin'
import AppIcon from '@/components/AppIcon.vue'

const loading = ref(true)
const error   = ref('')

const settings = ref<SystemSetting[]>([])
const saving   = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    settings.value = await adminService.getSettings()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load settings'
  } finally {
    loading.value = false
  }
}

async function save(s: SystemSetting) {
  saving.value = s.key
  try {
    await adminService.updateSetting(s.key, s.value)
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to save setting')
  } finally {
    saving.value = null
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading settings…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load settings</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Platform-wide configuration</p>
        <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>System Settings</h3>
        </div>
        <div style="display:flex;flex-direction:column">
          <div v-for="s in settings" :key="s.key" style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--border-2)">
            <div>
              <div class="cell-strong">{{ s.key }}</div>
              <div class="cell-mut">{{ s.description }}</div>
            </div>
            <div class="center" style="gap:10px">
              <input v-model="s.value" class="form-input" style="width:200px;text-align:right;font-family:monospace" />
              <button class="btn btn-primary btn-sm" :disabled="saving === s.key" @click="save(s)">
                {{ saving === s.key ? 'Saving…' : 'Save' }}
              </button>
            </div>
          </div>
          <div v-if="settings.length === 0" class="empty">
            <div class="empty-icon"><AppIcon name="settings" :size="26" /></div>
            <h4>No settings</h4>
            <p>No system settings are configured.</p>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
