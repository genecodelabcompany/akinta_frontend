<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { adminService } from '@/services/admin'
import { supportService } from '@/services/support'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const raw = ref<any[]>([])
const loading = ref(false)

const tickets = computed(() =>
  raw.value.map((t) => ({
    id: t.id,
    subject: t.subject,
    user: t.user ? `${t.user.firstName ?? ''} ${t.user.lastName ?? ''}`.trim() || t.user.email : '—',
    category: t.category,
    status: String(t.status || '').toLowerCase(),
    priority: String(t.priority || '').toLowerCase(),
    messages: t._count?.messages ?? 0,
    created: new Date(t.createdAt).toLocaleDateString(),
  })),
)
const open = computed(() => tickets.value.filter((t) => ['open', 'in_progress', 'waiting_customer'].includes(t.status)).length)

async function load() {
  loading.value = true
  try { raw.value = (await adminService.tickets()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)

/* ── Thread + reply ───────────────────────────────────────── */
const active = ref<any>(null)
const loadingThread = ref(false)
const draft = ref('')
const sending = ref(false)
const threadEl = ref<HTMLElement | null>(null)
const fmtTime = (d: string) => new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const fromSupport = (m: any) => m.senderRole === 'SUPPORT' || m.senderRole === 'ADMIN'

async function openThread(id: string) {
  loadingThread.value = true
  try {
    active.value = await supportService.getTicket(id)
    await nextTick(); if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loadingThread.value = false }
}

async function reply() {
  const body = draft.value.trim()
  if (!body || !active.value) return
  sending.value = true
  try {
    await supportService.sendMessage(active.value.id, body)
    draft.value = ''
    active.value = await supportService.getTicket(active.value.id)
    await load()
    await nextTick(); if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { sending.value = false }
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Customer & seller support tickets</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <StatCard icon="receipt" tint="blue" label="Total tickets" :value="String(tickets.length)" delta="" :up="true" />
      <StatCard icon="help" tint="gold" label="Open" :value="String(open)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Resolved" :value="String(tickets.length - open)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!tickets.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppIcon name="receipt" :size="40" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No support tickets</h3>
      <p class="cell-mut" style="margin:0">Tickets raised by users will appear here.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Subject</th><th>From</th><th>Category</th><th>Priority</th><th>Status</th><th>Msgs</th><th class="right">Action</th></tr></thead>
        <tbody>
          <tr v-for="t in tickets" :key="t.id">
            <td class="cell-strong">{{ t.subject }}</td>
            <td>{{ t.user }}</td>
            <td class="muted">{{ t.category }}</td>
            <td><AppBadge :status="t.priority" /></td>
            <td><AppBadge :status="t.status" /></td>
            <td>{{ t.messages }}</td>
            <td class="right"><button class="btn btn-ghost btn-sm" @click="openThread(t.id)"><AppIcon name="chat" :size="14" /> Open</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Thread modal -->
    <Teleport to="body">
    <div v-if="active" class="sp-overlay" @click.self="active = null">
      <div class="sp-modal">
        <div class="sp-head">
          <div>
            <div class="cell-strong">{{ active.subject }}</div>
            <div class="cell-mut">{{ active.user ? (active.user.firstName + ' ' + active.user.lastName) : '' }} · {{ active.user?.email }}</div>
          </div>
          <button class="icon-btn" @click="active = null"><AppIcon name="x" :size="18" /></button>
        </div>
        <div ref="threadEl" class="sp-body">
          <div v-for="m in active.messages" :key="m.id" :class="['bubble-row', fromSupport(m) ? 'me' : 'them']">
            <div class="bubble">
              <div class="bubble-meta">{{ fromSupport(m) ? 'Support' : 'Customer' }} · {{ fmtTime(m.createdAt) }}</div>
              {{ m.body }}
            </div>
          </div>
        </div>
        <form class="sp-composer" @submit.prevent="reply">
          <input v-model="draft" placeholder="Type a reply…" />
          <button class="btn btn-primary" :disabled="sending || !draft.trim()">{{ sending ? '…' : 'Reply' }}</button>
        </form>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.sp-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.sp-modal { background: #fff; border-radius: 16px; width: 100%; max-width: 560px; height: 70vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.sp-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px; border-bottom: 1px solid var(--border-2); }
.sp-body { flex: 1; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 10px; background: var(--surface-2); }
.bubble-row { display: flex; }
.bubble-row.me { justify-content: flex-end; }
.bubble { max-width: 74%; padding: 9px 13px; border-radius: 14px; font-size: 14px; line-height: 1.45; }
.bubble-row.them .bubble { background: #fff; border: 1px solid var(--border); border-bottom-left-radius: 4px; }
.bubble-row.me .bubble { background: var(--accent); color: #fff; border-bottom-right-radius: 4px; }
.bubble-meta { font-size: 10.5px; opacity: .7; margin-bottom: 3px; }
.sp-composer { display: flex; gap: 10px; padding: 12px 14px; border-top: 1px solid var(--border-2); }
.sp-composer input { flex: 1; padding: 11px 14px; border: 1px solid var(--border); border-radius: 24px; outline: none; font-size: 14px; font-family: inherit; }
</style>
