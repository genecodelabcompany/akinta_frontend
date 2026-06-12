<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'

const data = ref<any>({ apiBaseUrl: '', webhooks: [], integrations: [] })
const loading = ref(false)

function copy(text: string) {
  navigator.clipboard?.writeText(text).then(() => toast.success('Copied')).catch(() => {})
}

async function load() {
  loading.value = true
  try { data.value = await adminService.integrations() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">API base URL, webhooks and integration status</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <div class="card-head"><h3>API base URL</h3></div>
      <div class="between" style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px">
        <span style="font-family:ui-monospace,monospace;font-size:13.5px">{{ data.apiBaseUrl }}</span>
        <button class="btn btn-ghost btn-sm" @click="copy(data.apiBaseUrl)"><AppIcon name="receipt" :size="14" /> Copy</button>
      </div>
    </div>

    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <div class="card-head"><h3>Webhooks</h3></div>
      <div v-for="w in data.webhooks" :key="w.name" class="between" style="padding:12px 0;border-bottom:1px solid var(--border-2)">
        <div>
          <div class="cell-strong">{{ w.name }}</div>
          <div class="cell-mut" style="font-family:ui-monospace,monospace;font-size:12px">{{ w.url }}</div>
        </div>
        <div class="center" style="gap:10px">
          <span class="badge no-dot" :style="{ background: w.configured ? '#dcfce7' : '#fef2f2', color: w.configured ? '#15803d' : '#b91c1c' }">{{ w.configured ? 'Configured' : 'Not configured' }}</span>
          <button class="btn btn-ghost btn-sm" @click="copy(w.url)">Copy</button>
        </div>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head"><h3>Integrations</h3></div>
      <div v-for="ig in data.integrations" :key="ig.key" class="between" style="padding:12px 0;border-bottom:1px solid var(--border-2)">
        <div>
          <div class="cell-strong">{{ ig.name }}</div>
          <div class="cell-mut" style="font-family:ui-monospace,monospace;font-size:12px">{{ ig.key }}</div>
        </div>
        <span class="badge no-dot" :style="{ background: ig.configured ? '#dcfce7' : '#fef9c3', color: ig.configured ? '#15803d' : '#92400e' }">
          {{ ig.configured ? 'Live' : 'Needs key' }}
        </span>
      </div>
    </div>
  </div>
</template>
