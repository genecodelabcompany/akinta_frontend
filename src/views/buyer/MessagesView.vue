<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { supportService } from '@/services/support'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'

const tickets = ref<any[]>([])
const loading = ref(false)
const active = ref<any>(null)        // selected ticket (with messages)
const loadingThread = ref(false)
const draft = ref('')
const sending = ref(false)
const threadEl = ref<HTMLElement | null>(null)

const showNew = ref(false)
const creating = ref(false)
const form = reactive({ subject: '', message: '' })

function lastPreview(t: any): string {
  const m = t.messages?.[0]
  return m ? m.body : ''
}
const statusTint: Record<string, string> = { OPEN: '#16a34a', IN_PROGRESS: '#2563eb', RESOLVED: '#64748b', CLOSED: '#64748b' }

async function loadList() {
  loading.value = true
  try { tickets.value = (await supportService.myTickets()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(loadList)

async function open(t: any) {
  loadingThread.value = true
  try {
    active.value = await supportService.getTicket(t.id)
    await nextTick()
    scrollDown()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loadingThread.value = false }
}

function scrollDown() {
  if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
}

async function send() {
  const body = draft.value.trim()
  if (!body || !active.value) return
  sending.value = true
  try {
    await supportService.sendMessage(active.value.id, body)
    draft.value = ''
    active.value = await supportService.getTicket(active.value.id)
    await loadList()
    await nextTick(); scrollDown()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { sending.value = false }
}

function openNew() { form.subject = ''; form.message = ''; showNew.value = true }
async function create() {
  if (!form.subject.trim() || !form.message.trim()) return toast.error('Subject and message are required')
  creating.value = true
  try {
    const t = await supportService.createTicket({ subject: form.subject.trim(), message: form.message.trim() })
    showNew.value = false
    await loadList()
    await open(t)
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { creating.value = false }
}

const fmtTime = (d: string) => new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const mine = (m: any) => m.senderRole === 'CUSTOMER'
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:18px">
      <div>
        <h2 style="margin:0;font-size:22px;font-weight:800">Messages</h2>
        <p class="muted" style="margin:2px 0 0;font-size:13px">Chat with KINTA support</p>
      </div>
      <button class="btn btn-primary" @click="openNew"><AppIcon name="plus" :size="16" /> New message</button>
    </div>

    <div class="msg-shell card">
      <!-- Conversation list -->
      <div class="msg-list">
        <div v-if="loading" class="msg-empty">Loading…</div>
        <div v-else-if="!tickets.length" class="msg-empty">
          <AppIcon name="chat" :size="34" style="color:var(--muted);margin-bottom:8px" />
          <p style="margin:0;font-weight:600">No conversations</p>
          <p class="muted" style="margin:4px 0 0;font-size:12.5px">Start one with “New message”.</p>
        </div>
        <button
          v-for="t in tickets" :key="t.id"
          :class="['msg-item', active && active.id === t.id ? 'on' : '']"
          @click="open(t)"
        >
          <div class="between" style="gap:8px">
            <span class="cell-strong" style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ t.subject }}</span>
            <span class="dot" :style="{ background: statusTint[t.status] || '#64748b' }" />
          </div>
          <div class="muted" style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px">{{ lastPreview(t) }}</div>
        </button>
      </div>

      <!-- Thread -->
      <div class="msg-thread">
        <template v-if="active">
          <div class="msg-head">
            <div class="cell-strong">{{ active.subject }}</div>
            <span class="badge no-dot" :style="{ background: (statusTint[active.status]||'#64748b')+'1a', color: statusTint[active.status]||'#64748b' }">{{ active.status }}</span>
          </div>
          <div ref="threadEl" class="msg-body">
            <div v-for="m in active.messages" :key="m.id" :class="['bubble-row', mine(m) ? 'me' : 'them']">
              <div class="bubble">
                <div class="bubble-meta">{{ mine(m) ? 'You' : 'KINTA Support' }} · {{ fmtTime(m.createdAt) }}</div>
                {{ m.body }}
              </div>
            </div>
          </div>
          <form class="msg-composer" @submit.prevent="send">
            <input v-model="draft" placeholder="Type a message…" />
            <button class="btn btn-primary" :disabled="sending || !draft.trim()">{{ sending ? '…' : 'Send' }}</button>
          </form>
        </template>
        <div v-else class="msg-empty" style="height:100%">
          <AppIcon name="chat" :size="40" style="color:var(--muted);margin-bottom:10px" />
          <p style="margin:0;font-weight:600">Select a conversation</p>
          <p class="muted" style="margin:4px 0 0;font-size:12.5px">or start a new one.</p>
        </div>
      </div>
    </div>

    <!-- New conversation modal -->
    <Teleport to="body">
    <div v-if="showNew" class="msg-overlay" @click.self="showNew = false">
      <div class="msg-modal">
        <h3 style="margin:0 0 14px">New message</h3>
        <div class="msg-fg"><label>Subject</label><input v-model="form.subject" class="form-input" placeholder="e.g. Question about my order" /></div>
        <div class="msg-fg"><label>Message</label><textarea v-model="form.message" rows="4" class="form-input" placeholder="How can we help?" /></div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:6px">
          <button class="btn btn-ghost" @click="showNew = false">Cancel</button>
          <button class="btn btn-primary" :disabled="creating" @click="create">{{ creating ? 'Sending…' : 'Send' }}</button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.msg-shell { display: grid; grid-template-columns: 300px 1fr; height: calc(100vh - 220px); min-height: 440px; overflow: hidden; }
.msg-list { border-right: 1px solid var(--border-2); overflow-y: auto; }
.msg-item { display: block; width: 100%; text-align: left; padding: 13px 16px; border: none; border-bottom: 1px solid var(--border-3); background: none; cursor: pointer; }
.msg-item:hover { background: var(--surface-2); }
.msg-item.on { background: var(--surface-3); }
.dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 8px; }
.msg-thread { display: flex; flex-direction: column; min-width: 0; }
.msg-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--border-2); }
.msg-body { flex: 1; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 10px; background: var(--surface-2); }
.bubble-row { display: flex; }
.bubble-row.me { justify-content: flex-end; }
.bubble { max-width: 72%; padding: 9px 13px; border-radius: 14px; font-size: 14px; line-height: 1.45; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
.bubble-row.them .bubble { background: #fff; border: 1px solid var(--border); border-bottom-left-radius: 4px; }
.bubble-row.me .bubble { background: var(--accent); color: #fff; border-bottom-right-radius: 4px; }
.bubble-meta { font-size: 10.5px; opacity: .7; margin-bottom: 3px; }
.msg-composer { display: flex; gap: 10px; padding: 12px 14px; border-top: 1px solid var(--border-2); }
.msg-composer input { flex: 1; padding: 11px 14px; border: 1px solid var(--border); border-radius: 24px; outline: none; font-size: 14px; font-family: inherit; }
.msg-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 40px 20px; color: var(--ink); }
.msg-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.msg-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 460px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.msg-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.msg-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; resize: vertical; }
</style>
