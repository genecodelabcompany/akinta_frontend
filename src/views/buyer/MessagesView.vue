<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { messagingService, type ApiConversation, type ApiMessage } from '@/services/messaging'
import { useAuth } from '@/composables/useAuth'
import AppIcon from '@/components/AppIcon.vue'

const route = useRoute()
const { session } = useAuth()

interface DisplayMessage {
  id: string; text: string; sender: 'me' | 'store'; time: string
}

interface DisplayConversation {
  id: string; storeName: string; storeTint: string
  lastMessage: string; lastTime: string; unread: number; messages: DisplayMessage[]
  participantIds: string[]
}

const conversations = ref<DisplayConversation[]>([])
const loading = ref(true)
const activeId = ref('')
const messageQ = ref('')
const sending = ref(false)
const chatBottom = ref<HTMLElement | null>(null)
const searchQ = ref('')
const showSidebar = ref(true)
const currentUserId = ref('')

const TINT_BG: Record<string, [string, string]> = {
  blue:   ['#dbeafe', '#1d4ed8'], rose:   ['#fce7f3', '#be185d'],
  green:  ['#dcfce7', '#15803d'], gold:   ['#fef9c3', '#92400e'],
  violet: ['#ede9fe', '#6d28d9'], teal:   ['#ccfbf1', '#0f766e'],
  slate:  ['#f1f5f9', '#475569'],
}

function nameFromConv(c: ApiConversation): string {
  const other = c.participants.find((p: any) => p.userId !== currentUserId.value)
  if (other) return `${other.user.firstName} ${other.user.lastName}`.trim() || 'Seller'
  return c.title ?? 'Chat'
}

function tintFromConv(c: ApiConversation): string {
  const keys = Object.keys(TINT_BG)
  const name = nameFromConv(c)
  return keys[(name.charCodeAt(0) || 0) % keys.length] ?? 'slate'
}

function fmtTime(s: string): string {
  const d = new Date(s)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

function mapMsg(m: ApiMessage): DisplayMessage {
  return {
    id: m.id, text: m.content,
    sender: m.senderId === currentUserId.value ? 'me' : 'store',
    time: fmtTime(m.createdAt),
  }
}

async function fetchConversations() {
  try {
    const res = await messagingService.getConversations(1, 50)
    const list = Array.isArray(res?.data) ? res.data : []
    currentUserId.value = session.value?.id ?? list[0]?.participants?.[0]?.userId ?? ''
    conversations.value = list.map((c: ApiConversation) => ({
      id: c.id, storeName: nameFromConv(c), storeTint: tintFromConv(c),
      lastMessage: '', lastTime: '', unread: c.unreadCount ?? 0,
      messages: [], participantIds: c.participants.map((p: any) => p.userId),
    }))
  } catch { /* offline — keep existing */ }
}

async function fetchMessages(convId: string) {
  const conv = conversations.value.find(c => c.id === convId)
  if (!conv) return
  try {
    const res = await messagingService.getMessages(convId, 1, 100)
    const list = Array.isArray(res?.data) ? res.data : []
    conv.messages = list.map(mapMsg)
    if (conv.messages.length) {
      conv.lastMessage = conv.messages[conv.messages.length - 1].text
      conv.lastTime = conv.messages[conv.messages.length - 1].time
    }
  } catch { /* leave empty */ }
}

async function sendMsg() {
  const text = messageQ.value.trim()
  if (!text || sending.value || !activeId.value) return
  sending.value = true
  messageQ.value = ''

  const conv = conversations.value.find(c => c.id === activeId.value)
  try {
    const msg = await messagingService.sendMessage(activeId.value, text)
    if (conv) {
      conv.messages.push(mapMsg(msg))
      conv.lastMessage = text
      conv.lastTime = 'Just now'
    }
  } catch {
    if (conv) {
      conv.messages.push({ id: `m${Date.now()}`, text, sender: 'me', time: 'Just now' })
      conv.lastMessage = text
      conv.lastTime = 'Just now'
    }
  } finally {
    sending.value = false
    scrollBottom()
  }
}

async function selectConvo(id: string) {
  activeId.value = id
  const c = conversations.value.find(x => x.id === id)
  if (c) {
    c.unread = 0
    await fetchMessages(id)
  }
  if (window.innerWidth < 700) showSidebar.value = false
  scrollBottom()
}

function scrollBottom() {
  nextTick(() => chatBottom.value?.scrollIntoView({ behavior: 'smooth' }))
}
watch(activeId, () => scrollBottom())

const active = computed(() => conversations.value.find(c => c.id === activeId.value) ?? conversations.value[0])
const filteredConvos = computed(() => {
  if (!searchQ.value) return conversations.value
  return conversations.value.filter(c => c.storeName.toLowerCase().includes(searchQ.value.toLowerCase()))
})

function initials(n: string) { return n.split(' ').map(w => w[0]).slice(0, 2).join('') }

onMounted(async () => {
  loading.value = true
  await fetchConversations()
  loading.value = false

  const storeName = route.query.store as string | undefined
  const userId    = route.query.userId as string | undefined
  const title     = route.query.title as string | undefined

  if (storeName && conversations.value.length > 0) {
    const match = conversations.value.find(c => c.storeName.toLowerCase().includes(storeName.toLowerCase()))
    if (match) selectConvo(match.id)
  }

  if (!activeId.value && userId && conversations.value.length === 0) {
    // No conversations at all — create one
    try {
      const conv = await messagingService.createConversation({
        participantIds: [userId],
        title: title || storeName || 'Chat',
        type: 'DIRECT',
      })
      await fetchConversations()
      const found = conversations.value.find(c => c.id === conv.id)
      if (found) selectConvo(found.id)
    } catch { /* handle gracefully */ }
  }

  if (conversations.value.length > 0 && !activeId.value) {
    selectConvo(conversations.value[0].id)
  }

  if (window.innerWidth < 700 && activeId.value) showSidebar.value = false

  // Poll for new messages every 5 seconds
  let pollTimer: ReturnType<typeof setInterval>
  pollTimer = setInterval(async () => {
    if (!activeId.value) return
    try {
      const res = await messagingService.getMessages(activeId.value, 1, 100)
      const list = Array.isArray(res?.data) ? res.data : []
      const conv = conversations.value.find(c => c.id === activeId.value)
      if (!conv) return
      const existingIds = new Set(conv.messages.map(m => m.id))
      const newMsgs = list.filter((m: ApiMessage) => !existingIds.has(m.id))
      if (newMsgs.length > 0) {
        newMsgs.forEach((m: ApiMessage) => conv.messages.push(mapMsg(m)))
        scrollBottom()
      }
    } catch { /* polling failed — ignore */ }
  }, 5000)
  pollTimerRef = pollTimer
})

let pollTimerRef: ReturnType<typeof setInterval> | null = null
onUnmounted(() => {
  if (pollTimerRef) clearInterval(pollTimerRef)
})
</script>

<template>
  <div class="msg-root view-anim">

    <div v-if="loading" class="empty" style="flex:1;display:grid;place-items:center">
      <div class="empty-icon"><AppIcon name="sparkles" :size="28" /></div>
      <p>Loading messages...</p>
    </div>

    <div v-else-if="conversations.length === 0" class="empty" style="flex:1;display:grid;place-items:center">
      <div class="empty-icon"><AppIcon name="whatsapp" :size="40" /></div>
      <h4>No messages yet</h4>
      <p style="color:var(--muted)">Start a conversation from a store page or after placing an order.</p>
    </div>

    <template v-else>
      <!-- Sidebar -->
      <aside class="msg-sidebar" :class="{ 'mob-hidden': !showSidebar }">
        <div class="msg-sidebar-head">
          <h2 class="msg-sidebar-title">Messages</h2>
          <div class="msg-search">
            <AppIcon name="search" :size="14" style="color:var(--muted-2)" />
            <input v-model="searchQ" placeholder="Search conversations…" />
          </div>
        </div>
        <div class="msg-convo-list">
          <button v-for="c in filteredConvos" :key="c.id" class="msg-convo-item" :class="{ active: c.id === activeId }" @click="selectConvo(c.id)">
            <div class="msg-av-wrap">
              <div class="msg-avatar" :style="{ background: TINT_BG[c.storeTint]?.[0], color: TINT_BG[c.storeTint]?.[1] }">{{ initials(c.storeName) }}</div>
            </div>
            <div class="msg-convo-info">
              <div class="msg-convo-top"><span class="msg-convo-name">{{ c.storeName }}</span><span class="msg-convo-time">{{ c.lastTime }}</span></div>
              <div class="msg-convo-preview">
                <span class="msg-convo-text truncate">{{ c.lastMessage }}</span>
                <span v-if="c.unread > 0" class="msg-badge">{{ c.unread }}</span>
              </div>
            </div>
          </button>
          <div v-if="filteredConvos.length === 0" class="msg-empty-search">No conversations found</div>
        </div>
      </aside>

      <!-- Chat -->
      <section class="msg-chat" :class="{ 'mob-hidden': showSidebar }">
        <div class="msg-chat-head" v-if="active">
          <button class="icon-btn mob-back" @click="showSidebar = true"><AppIcon name="arrow-left" :size="18" /></button>
          <div class="msg-av-wrap">
            <div class="msg-avatar" :style="{ background: TINT_BG[active.storeTint]?.[0], color: TINT_BG[active.storeTint]?.[1] }">{{ initials(active.storeName) }}</div>
          </div>
          <div><div class="msg-chat-name">{{ active.storeName }}</div></div>
        </div>

        <div class="msg-body">
          <div v-for="msg in active?.messages" :key="msg.id" class="msg-row" :class="msg.sender">
            <div v-if="msg.sender === 'store'" class="msg-avatar msg-avatar-sm" :style="{ background: TINT_BG[active?.storeTint ?? 'slate']?.[0], color: TINT_BG[active?.storeTint ?? 'slate']?.[1] }">{{ initials(active?.storeName ?? '') }}</div>
            <div class="msg-bubble-wrap">
              <div class="msg-bubble" :class="msg.sender">{{ msg.text }}</div>
              <div class="msg-meta"><span class="msg-time">{{ msg.time }}</span></div>
            </div>
          </div>

          <div v-if="active && active.messages.length === 0" class="msg-empty-chat">
            <div class="msg-avatar" style="width:56px;height:56px;font-size:18px;margin:0 auto 12px" :style="{ background: TINT_BG[active.storeTint]?.[0], color: TINT_BG[active.storeTint]?.[1] }">{{ initials(active.storeName) }}</div>
            <div style="font-weight:700;color:var(--ink)">{{ active.storeName }}</div>
            <p class="muted" style="font-size:13px;margin:6px 0 0">Send a message to start</p>
          </div>
          <div ref="chatBottom" />
        </div>

        <div class="msg-input-bar">
          <div class="msg-input-wrap">
            <input v-model="messageQ" class="msg-input" placeholder="Type a message…" @keyup.enter="sendMsg" />
            <button class="msg-send-btn" :disabled="!messageQ.trim() || sending" @click="sendMsg"><AppIcon name="send" :size="17" /></button>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.msg-root { display: flex; height: calc(100vh - 64px); background: var(--bg); border-radius: var(--r-xl); overflow: hidden; border: 1px solid var(--border); box-shadow: var(--shadow-sm); }
.msg-sidebar { width: 300px; flex: 0 0 300px; border-right: 1px solid var(--border); display: flex; flex-direction: column; background: var(--surface); overflow: hidden; }
.msg-sidebar-head { padding: 20px 16px 12px; border-bottom: 1px solid var(--border-3); flex: 0 0 auto; }
.msg-sidebar-title { font-size: 17px; font-weight: 800; color: var(--ink); margin: 0 0 12px; letter-spacing: -.02em; }
.msg-search { display: flex; align-items: center; gap: 8px; background: var(--surface-2); border: 1.5px solid var(--border); border-radius: 10px; padding: 0 12px; height: 36px; }
.msg-search input { flex: 1; border: none; background: none; outline: none; font-size: 13px; color: var(--ink); font-family: inherit; }
.msg-search input::placeholder { color: var(--muted-2); }
.msg-convo-list { flex: 1; overflow-y: auto; }
.msg-convo-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 14px 16px; background: none; border: none; border-bottom: 1px solid var(--border-3); cursor: pointer; text-align: left; transition: background var(--t-fast); }
.msg-convo-item:hover { background: var(--surface-2); }
.msg-convo-item.active { background: var(--green-50); border-left: 3px solid var(--accent); padding-left: 13px; }
.msg-convo-info { flex: 1; min-width: 0; }
.msg-convo-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4px; }
.msg-convo-name { font-size: 13.5px; font-weight: 700; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.msg-convo-time { font-size: 11px; color: var(--muted-2); white-space: nowrap; flex: 0 0 auto; }
.msg-convo-preview { display: flex; align-items: center; gap: 6px; }
.msg-convo-text { font-size: 12.5px; color: var(--muted); flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.msg-badge { flex: 0 0 auto; min-width: 18px; height: 18px; border-radius: 9px; background: var(--accent); color: #fff; font-size: 10px; font-weight: 700; display: grid; place-items: center; padding: 0 4px; }
.msg-empty-search { padding: 32px; text-align: center; color: var(--muted); font-size: 13.5px; }
.msg-av-wrap { position: relative; flex: 0 0 auto; }
.msg-avatar { width: 42px; height: 42px; border-radius: 50%; flex: 0 0 42px; display: grid; place-items: center; font-size: 14px; font-weight: 800; letter-spacing: -.02em; }
.msg-avatar-sm { width: 30px; height: 30px; flex: 0 0 30px; font-size: 11px; align-self: flex-end; }
.msg-chat { flex: 1; display: flex; flex-direction: column; min-width: 0; background: var(--bg); }
.msg-chat-head { display: flex; align-items: center; gap: 12px; padding: 14px 20px; border-bottom: 1px solid var(--border); background: var(--surface); flex: 0 0 auto; }
.msg-chat-name { font-size: 15px; font-weight: 800; color: var(--ink); }
.mob-back { display: none; }
.msg-body { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; scroll-behavior: smooth; }
.msg-row { display: flex; align-items: flex-end; gap: 8px; }
.msg-row.me { flex-direction: row-reverse; }
.msg-bubble-wrap { display: flex; flex-direction: column; max-width: 70%; }
.msg-row.me .msg-bubble-wrap { align-items: flex-end; }
.msg-bubble { padding: 10px 14px; border-radius: 18px; font-size: 14px; line-height: 1.55; word-break: break-word; }
.msg-bubble.store { background: var(--surface); color: var(--ink); border: 1px solid var(--border-3); border-bottom-left-radius: 4px; }
.msg-bubble.me { background: var(--accent); color: #fff; border-bottom-right-radius: 4px; }
.msg-meta { display: flex; align-items: center; gap: 4px; margin-top: 3px; padding: 0 2px; }
.msg-time { font-size: 11px; color: var(--muted-2); }
.msg-empty-chat { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 40px 0; }
.msg-input-bar { flex: 0 0 auto; padding: 14px 20px; border-top: 1px solid var(--border); background: var(--surface); }
.msg-input-wrap { display: flex; align-items: center; gap: 8px; background: var(--bg); border: 1.5px solid var(--border); border-radius: 14px; padding: 6px 8px 6px 14px; transition: border-color var(--t-fast), box-shadow var(--t-fast); }
.msg-input-wrap:focus-within { border-color: var(--accent); box-shadow: var(--shadow-focus); }
.msg-input { flex: 1; border: none; background: none; outline: none; font-size: 14px; color: var(--ink); font-family: inherit; }
.msg-input::placeholder { color: var(--muted-2); }
.msg-send-btn { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px; border: none; cursor: pointer; background: var(--accent); color: #fff; transition: background var(--t-fast), transform var(--t-fast), opacity var(--t-fast); flex: 0 0 38px; }
.msg-send-btn:hover:not(:disabled) { background: var(--green-700); transform: scale(1.06); }
.msg-send-btn:disabled { opacity: .45; cursor: default; }
@media (max-width: 700px) { .msg-sidebar { width: 100%; flex: 0 0 100%; border-right: none; } .msg-sidebar.mob-hidden { display: none; } .msg-chat { width: 100%; } .msg-chat.mob-hidden { display: none; } .mob-back { display: grid; } }
</style>