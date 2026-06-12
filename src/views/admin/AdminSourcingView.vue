<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const raw = ref<any[]>([])
const loading = ref(false)
const search = ref('')

const rows = computed(() =>
  raw.value.map((r) => ({
    id: r.id,
    desc: r.description || 'Image sourcing request',
    user: r.user ? `${r.user.firstName ?? ''} ${r.user.lastName ?? ''}`.trim() || r.user.email : '—',
    status: String(r.status || '').toLowerCase(),
    matches: r.matches?.length || 0,
    created: new Date(r.createdAt).toLocaleDateString(),
  })),
)
const list = computed(() => (search.value ? rows.value.filter((r) => r.desc.toLowerCase().includes(search.value.toLowerCase())) : rows.value))
const pending = computed(() => rows.value.filter((r) => r.status === 'pending').length)
const matched = computed(() => rows.value.filter((r) => r.status === 'matched').length)

async function load() {
  loading.value = true
  try { raw.value = (await adminService.sourcing()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">China sourcing & supplier matching requests</p>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search requests…" /></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <StatCard icon="globe" tint="blue" label="Total requests" :value="String(rows.length)" delta="" :up="true" />
      <StatCard icon="clock" tint="gold" label="Pending" :value="String(pending)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Matched" :value="String(matched)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppIcon name="globe" :size="40" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No sourcing requests yet</h3>
      <p class="cell-mut" style="margin:0">Seller sourcing requests will appear here for review.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Request</th><th>Requested by</th><th>Status</th><th>Matches</th><th class="right">Created</th></tr></thead>
        <tbody>
          <tr v-for="r in list" :key="r.id">
            <td class="cell-strong">{{ r.desc }}</td>
            <td>{{ r.user }}</td>
            <td><AppBadge :status="r.status" /></td>
            <td>{{ r.matches }}</td>
            <td class="right muted">{{ r.created }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
