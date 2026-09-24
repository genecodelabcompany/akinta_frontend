<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from 'vue'
import { inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { messagingService, type ApiConversation, type ApiMessage } from '@/services/messaging'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppTile from '@/components/AppTile.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const tab = ref<'overview' | 'chats' | 'broadcasts'>('overview')

// ── Connection state ───────────────────────────────────────────────────────
const isConnected = ref(true)
const waPhone     = '+233 24 555 0192'
const waName      = 'Boss Wear GH'

// ── Automations ───────────────────────────────────────────────────────────
const automations = ref([
  { t: 'Welcome message',      d: 'Greets every new chat with your store intro',        icon: 'whatsapp', tint: 'teal',   on: true  },
  { t: 'Catalog auto-reply',   d: 'Sends product cards when a customer asks for prices', icon: 'layers',   tint: 'blue',   on: true  },
  { t: 'Order confirmation',   d: 'Confirms orders and shares escrow protection info',   icon: 'check',    tint: 'green',  on: true  },
  { t: 'Abandoned cart nudge', d: 'Follows up after 2h if checkout is incomplete',      icon: 'cart',     tint: 'gold',   on: false },
  { t: 'Delivery update',      d: 'Auto-sends tracking info when rider picks up',       icon: 'truck',    tint: 'violet', on: true  },
])

// ── Customer chats ────────────────────────────────────────────────────────
interface CustMsg  { id: string; text: string; sender: 'me' | 'cust'; time: string }
interface CustChat {
  id: string; name: string; phone?: string; tint: string
  lastMessage: string; lastTime: string; unread: number
  messages: CustMsg[]
  participantIds: string[]
}

const chats = ref<CustChat[]>([])
const currentUserId = ref('')
const chatsLoading = ref(false)

function fmtTime(s: string): string {
  const d = new Date(s)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

async function fetchSellerConversations() {
  chatsLoading.value = true
  try {
    const res = await messagingService.getConversations(1, 50)
    const list = Array.isArray(res?.data) ? res.data : []
    currentUserId.value = list[0]?.participants?.find((p: any) => p.userId)?.userId ?? ''
    chats.value = list.map((c: ApiConversation) => {
      const other = c.participants.find((p: any) => p.userId !== currentUserId.value)
      const name = other ? `${other.user.firstName} ${other.user.lastName}`.trim() : (c.title ?? 'Customer')
      const tint = Object.keys(TINT_BG)[(name.charCodeAt(0) || 0) % Object.keys(TINT_BG).length] ?? 'slate'
      const lastMsg = c.messages?.[0]
      return {
        id: c.id, name,
        tint, lastMessage: lastMsg?.content ?? '', lastTime: lastMsg ? fmtTime(lastMsg.createdAt) : '',
        unread: c.unreadCount ?? 0,
        messages: [],
        participantIds: c.participants.map((p: any) => p.userId),
      }
    })
  } catch { /* leave empty */ }
  chatsLoading.value = false
}

async function fetchChatMessages(chatId: string) {
  const chat = chats.value.find(c => c.id === chatId)
  if (!chat || chat.messages.length > 0) return
  try {
    const res = await messagingService.getMessages(chatId, 1, 100)
    const list = Array.isArray(res?.data) ? res.data : []
    chat.messages = list.map((m: ApiMessage) => ({
      id: m.id, text: m.content,
      sender: m.senderId === currentUserId.value ? 'me' : 'cust',
      time: fmtTime(m.createdAt),
    }))
  } catch { /* leave empty */ }
}

onMounted(() => { fetchSellerConversations() })

let pollTimerRef: ReturnType<typeof setInterval> | null = null
onUnmounted(() => {
  if (pollTimerRef) clearInterval(pollTimerRef)
})

const TINT_BG: Record<string, [string, string]> = {
  blue:   ['#dbeafe', '#1d4ed8'],
  rose:   ['#fce7f3', '#be185d'],
  green:  ['#dcfce7', '#15803d'],
  gold:   ['#fef9c3', '#92400e'],
  violet: ['#ede9fe', '#6d28d9'],
  teal:   ['#ccfbf1', '#0f766e'],
  slate:  ['#f1f5f9', '#475569'],
}

const activeChatId = ref('')
const chatSearch   = ref('')
const chatMsgQ     = ref('')
const chatSending  = ref(false)
const chatBottom   = ref<HTMLElement | null>(null)

const activeChat = computed(() => {
  const found = chats.value.find(c => c.id === activeChatId.value)
  if (found) return found
  const first = chats.value[0]
  if (first) { activeChatId.value = first.id; return first }
  return null as unknown as CustChat
})

const filteredChats = computed(() => {
  const q = chatSearch.value.toLowerCase()
  if (!q) return chats.value
  return chats.value.filter(c => c.name.toLowerCase().includes(q) || (c.phone || '').includes(q))
})

function selectChat(id: string) {
  activeChatId.value = id
  const c = chats.value.find(x => x.id === id)
  if (c) {
    c.unread = 0
    fetchChatMessages(id)
  }
  // Start polling for this chat
  if (pollTimerRef) clearInterval(pollTimerRef)
  pollTimerRef = setInterval(async () => {
    if (!activeChatId.value) return
    try {
      const res = await messagingService.getMessages(activeChatId.value, 1, 100)
      const list = Array.isArray(res?.data) ? res.data : []
      const chat = chats.value.find(x => x.id === activeChatId.value)
      if (!chat) return
      const existingIds = new Set(chat.messages.map(m => m.id))
      const newMsgs = list.filter((m: any) => !existingIds.has(m.id))
      if (newMsgs.length > 0) {
        newMsgs.forEach((m: ApiMessage) => {
          chat.messages.push({
            id: m.id, text: m.content,
            sender: m.senderId === currentUserId.value ? 'me' : 'cust',
            time: fmtTime(m.createdAt),
          })
        })
        scrollChatBottom()
      }
    } catch { /* polling failed — ignore */ }
  }, 5000)
}

function scrollChatBottom() {
  nextTick(() => chatBottom.value?.scrollIntoView({ behavior: 'smooth' }))
}

watch(activeChatId, scrollChatBottom, { immediate: true })

async function sendChatMsg() {
  const text = chatMsgQ.value.trim()
  if (!text || chatSending.value || !activeChatId.value) return
  chatSending.value = true
  chatMsgQ.value = ''

  try {
    const msg = await messagingService.sendMessage(activeChatId.value, text)
    if (msg) {
      activeChat.value.messages.push({
        id: msg.id, text: msg.content, sender: 'me',
        time: fmtTime(msg.createdAt),
      })
      activeChat.value.lastMessage = text
      activeChat.value.lastTime = 'Just now'
    }
  } catch {
    // Fallback: push locally
    activeChat.value.messages.push({
      id: `m${Date.now()}`, text, sender: 'me',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    })
    activeChat.value.lastMessage = text
    activeChat.value.lastTime = 'Just now'
  } finally {
    scrollChatBottom()
    chatSending.value = false
  }
}

function initials(name: string) { return name.split(' ').map(w => w[0]).slice(0, 2).join('') }

// ── Broadcasts ────────────────────────────────────────────────────────────
interface Broadcast {
  id: string; title: string; message: string; sentTo: number
  delivered: number; read: number; date: string; status: 'sent' | 'draft'
}

const broadcasts = ref<Broadcast[]>([
  { id: 'b1', title: 'Weekend Flash Sale 🔥', message: 'Get 20% off all Ankara prints this weekend only! Limited stock. Shop now on KINTA 👉', sentTo: 1240, delivered: 1198, read: 843, date: 'Jun 14', status: 'sent' },
  { id: 'b2', title: 'New Arrivals — June Collection', message: 'Our June collection is here! 12 new styles, vibrant prints, all at unbeatable KINTA prices.', sentTo: 1240, delivered: 1205, read: 720, date: 'Jun 10', status: 'sent' },
  { id: 'b3', title: 'Restock Alert', message: 'Classic Black T-Shirt and White Canvas Sneakers are back in stock. Don\'t miss out!', sentTo: 0, delivered: 0, read: 0, date: 'Draft', status: 'draft' },
])

const showBroadcastModal = ref(false)
const broadcastForm = ref({ title: '', message: '' })

function openBroadcast() {
  broadcastForm.value = { title: '', message: '' }
  showBroadcastModal.value = true
}

function sendBroadcast() {
  if (!broadcastForm.value.title || !broadcastForm.value.message) return
  broadcasts.value.unshift({
    id: `b${Date.now()}`,
    title: broadcastForm.value.title,
    message: broadcastForm.value.message,
    sentTo: 1240,
    delivered: 0,
    read: 0,
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    status: 'sent',
  })
  showBroadcastModal.value = false
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="WhatsApp Store" sub="Sell in chat — catalog, broadcasts and smart auto-replies">
      <button v-if="tab === 'broadcasts'" class="btn btn-primary" @click="openBroadcast">
        <AppIcon name="megaphone" :size="16" /> New broadcast
      </button>
    </PageHead>

    <!-- Tab nav -->
    <div class="wa-tabs">
      <button :class="['wa-tab', tab === 'overview' ? 'active' : '']"    @click="tab = 'overview'">
        <AppIcon name="home" :size="14" /> Overview
      </button>
      <button :class="['wa-tab', tab === 'chats' ? 'active' : '']"       @click="tab = 'chats'">
        <AppIcon name="whatsapp" :size="14" /> Customer Chats
        <span v-if="chats.some(c => c.unread > 0)" class="wa-tab-badge">
          {{ chats.reduce((s, c) => s + c.unread, 0) }}
        </span>
      </button>
      <button :class="['wa-tab', tab === 'broadcasts' ? 'active' : '']"  @click="tab = 'broadcasts'">
        <AppIcon name="megaphone" :size="14" /> Broadcasts
      </button>
    </div>

    <!-- ════════════════ OVERVIEW ════════════════ -->
    <div v-if="tab === 'overview'">
      <!-- Stats -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="whatsapp" tint="teal"  label="WhatsApp sales (7d)" :value="fmt(6240)" delta="32%" :up="true" />
        <StatCard icon="users"    tint="blue"  label="Chats opened"        value="284"         delta="18%" :up="true" />
        <StatCard icon="check"    tint="green" label="Response rate"       value="98%"         delta="5%"  :up="true" />
        <StatCard icon="layers"   tint="gold"  label="Catalog synced"      value="8 / 8"       foot="all in sync" delta="—" :up="true" />
      </div>

      <div class="grid" style="grid-template-columns:1fr 340px;align-items:start">
        <div class="col" style="gap:var(--gap)">

          <!-- Connected number -->
          <div class="card card-pad">
            <div class="card-head">
              <h3>Connected number</h3>
              <AppBadge v-if="isConnected" status="active" text="Connected" />
              <AppBadge v-else status="pending" text="Not connected" />
            </div>

            <div v-if="isConnected" class="center" style="gap:12px">
              <AppTile icon="whatsapp" tint="teal" :size="48" :radius="14" />
              <div>
                <div class="cell-strong" style="font-size:16px">{{ waPhone }}</div>
                <div class="muted" style="font-size:13px">{{ waName }} · Business API</div>
              </div>
              <div style="margin-left:auto;display:flex;gap:8px">
                <button class="btn btn-ghost btn-sm">Manage</button>
                <button class="btn btn-ghost btn-sm" style="color:#dc2626" @click="isConnected = false">Disconnect</button>
              </div>
            </div>

            <!-- Not connected state -->
            <div v-else class="wa-connect-state">
              <div class="wa-connect-icon">
                <svg viewBox="0 0 24 24" width="36" height="36" fill="#25D366">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </div>
              <h4 style="margin:0 0 6px">Connect WhatsApp Business</h4>
              <p class="muted" style="font-size:13.5px;margin:0 0 20px;max-width:340px;text-align:center">
                Link your WhatsApp Business number to receive orders, send catalogs and run automations directly in chat.
              </p>
              <div class="wa-connect-steps">
                <div class="wa-step"><span class="wa-step-num">1</span> Apply for WhatsApp Business API</div>
                <div class="wa-step"><span class="wa-step-num">2</span> Enter your business phone number</div>
                <div class="wa-step"><span class="wa-step-num">3</span> Verify via OTP and go live</div>
              </div>
              <button class="btn btn-primary" style="margin-top:20px" @click="isConnected = true">
                <AppIcon name="whatsapp" :size="15" /> Connect now
              </button>
            </div>
          </div>

          <!-- Automations -->
          <div class="card card-pad">
            <div class="card-head"><h3>Automation</h3></div>
            <div v-for="a in automations" :key="a.t" class="insight">
              <span class="ico" :style="{ background: TINTS[a.tint][0], color: TINTS[a.tint][1] }">
                <AppIcon :name="a.icon" :size="19" />
              </span>
              <div style="flex:1">
                <div class="t1">{{ a.t }}</div>
                <div class="t2">{{ a.d }}</div>
              </div>
              <ToggleSwitch v-model="a.on" />
            </div>
          </div>
        </div>

        <!-- Phone preview -->
        <div class="wa-phone">
          <div class="wa-screen">
            <div class="wa-head">
              <div style="width:34px;height:34px;border-radius:50%;background:#0c4d44;display:grid;place-items:center;font-weight:700;font-size:13px;color:#fff">BW</div>
              <div style="flex:1">
                <div style="font-weight:700;font-size:14px;color:#fff">Boss Wear GH</div>
                <div style="font-size:11px;opacity:.8;color:#fff">online · typically replies fast</div>
              </div>
            </div>
            <div class="wa-body">
              <div class="wa-msg wa-in">
                Welcome to KINTA Store! 🎉 What would you like to do today?
                <div class="wa-time">10:24</div>
              </div>
              <div class="wa-quick">
                <button>Browse products</button>
                <button>Track order</button>
                <button>Promotions</button>
              </div>
              <div class="wa-msg wa-out">
                Show me your sneakers
                <div class="wa-time">10:25</div>
              </div>
              <div class="wa-card">
                <div class="ph-stripe" style="height:70px"><span class="lab">photo</span></div>
                <div style="padding:8px 10px">
                  <div style="font-weight:700;font-size:13px">White Canvas Sneakers</div>
                  <div style="color:#075E54;font-weight:700;font-size:13px;margin-top:2px">GHS 175</div>
                  <button style="margin-top:7px;width:100%;background:#075E54;color:#fff;border:none;border-radius:8px;padding:7px;font-weight:600;font-size:12px;cursor:pointer">Add to cart</button>
                </div>
              </div>
              <div class="wa-msg wa-in">
                Tap any item to add it. Pay securely — your money is held in escrow until you confirm delivery. 🛡️
                <div class="wa-time">10:25</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ════════════════ CHATS ════════════════ -->
    <div v-if="tab === 'chats'" class="wa-chat-root">

      <!-- Sidebar -->
      <aside class="wa-chat-sidebar">
        <div class="wa-chat-sidebar-head">
          <div class="msg-search">
            <AppIcon name="search" :size="14" style="color:var(--muted-2)" />
            <input v-model="chatSearch" placeholder="Search customers…" />
          </div>
        </div>
        <div class="wa-chat-list">
          <button
            v-for="c in filteredChats"
            :key="c.id"
            class="wa-chat-item"
            :class="{ active: c.id === activeChatId }"
            @click="selectChat(c.id)"
          >
            <div class="wa-av-wrap">
              <div class="wa-cust-av" :style="{ background: TINT_BG[c.tint]?.[0], color: TINT_BG[c.tint]?.[1] }">
                {{ initials(c.name) }}
              </div>
            </div>
            <div class="wa-cust-info">
              <div class="wa-cust-top">
                <span class="wa-cust-name">{{ c.name }}</span>
                <span class="wa-cust-time">{{ c.lastTime }}</span>
              </div>
              <div class="wa-cust-preview">
                <span class="wa-cust-last">{{ c.lastMessage }}</span>
                <span v-if="c.unread > 0" class="wa-unread">{{ c.unread }}</span>
              </div>
            </div>
          </button>
        </div>
      </aside>

      <!-- Chat panel -->
      <section class="wa-chat-panel">
        <template v-if="activeChat">
          <div class="wa-chat-head">
            <div class="wa-av-wrap">
              <div class="wa-cust-av lg" :style="{ background: TINT_BG[activeChat.tint]?.[0], color: TINT_BG[activeChat.tint]?.[1] }">
                {{ initials(activeChat.name) }}
              </div>
            </div>
            <div>
              <div class="wa-chat-cust-name">{{ activeChat.name }}</div>
              <div class="wa-chat-cust-phone">{{ activeChat.phone }}</div>
            </div>
            <div style="margin-left:auto;display:flex;gap:8px" v-if="activeChat.phone">
              <a
                :href="`https://wa.me/${activeChat.phone}`"
                target="_blank"
                class="btn btn-ghost btn-sm"
                style="display:flex;align-items:center;gap:6px;color:#15803d;border-color:#bbf7d0"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="#25D366">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Open in WhatsApp
              </a>
            </div>
          </div>

          <div class="wa-messages">
            <div
              v-for="m in activeChat.messages"
              :key="m.id"
              class="wa-msg-row"
              :class="m.sender"
            >
              <div
                v-if="m.sender === 'cust'"
                class="wa-cust-av sm"
                :style="{ background: TINT_BG[activeChat.tint]?.[0], color: TINT_BG[activeChat.tint]?.[1] }"
              >{{ initials(activeChat.name) }}</div>
              <div class="wa-bubble-wrap">
                <div class="wa-bubble" :class="m.sender">{{ m.text }}</div>
                <div class="wa-msg-time">{{ m.time }}</div>
              </div>
            </div>
            <div v-if="chatSending" class="wa-msg-row cust">
              <div class="wa-cust-av sm" :style="{ background: TINT_BG[activeChat.tint]?.[0], color: TINT_BG[activeChat.tint]?.[1] }">
                {{ initials(activeChat.name) }}
              </div>
              <div class="wa-bubble cust wa-typing"><span/><span/><span/></div>
            </div>
            <div ref="chatBottom" />
          </div>

          <div class="wa-chat-input-bar">
            <div class="wa-chat-input-wrap">
              <input
                v-model="chatMsgQ"
                class="wa-chat-input"
                placeholder="Reply to customer…"
                @keyup.enter="sendChatMsg"
              />
              <button class="msg-send-btn" :disabled="!chatMsgQ.trim() || chatSending" @click="sendChatMsg">
                <AppIcon name="send" :size="16" />
              </button>
            </div>
          </div>
        </template>
        <div v-else class="empty" style="padding:60px 0">
          <div class="empty-icon"><AppIcon name="whatsapp" :size="32" /></div>
          <p>No customer chats yet. When a customer messages you on KINTA, conversations will appear here.</p>
        </div>
      </section>
    </div>

    <!-- ════════════════ BROADCASTS ════════════════ -->
    <div v-if="tab === 'broadcasts'" class="col" style="gap:var(--gap)">
      <div
        v-for="b in broadcasts"
        :key="b.id"
        class="card card-pad wa-broadcast-card"
      >
        <div class="wa-bc-head">
          <div>
            <div class="wa-bc-title">{{ b.title }}</div>
            <div class="wa-bc-date muted" style="font-size:12.5px">{{ b.date }}</div>
          </div>
          <span
            class="badge"
            :style="b.status === 'sent'
              ? 'background:#dcfce7;color:#15803d'
              : 'background:#f1f5f9;color:#475569'"
          >{{ b.status === 'sent' ? 'Sent' : 'Draft' }}</span>
        </div>

        <p class="wa-bc-msg">{{ b.message }}</p>

        <div v-if="b.status === 'sent'" class="wa-bc-stats">
          <div class="wa-bc-stat">
            <AppIcon name="users" :size="13" style="color:var(--muted)" />
            <span>{{ b.sentTo.toLocaleString() }} sent</span>
          </div>
          <div class="wa-bc-stat">
            <AppIcon name="check" :size="13" style="color:#3b82f6" />
            <span>{{ b.delivered.toLocaleString() }} delivered</span>
          </div>
          <div class="wa-bc-stat">
            <AppIcon name="eye" :size="13" style="color:var(--accent)" />
            <span>{{ b.read.toLocaleString() }} read ({{ Math.round(b.read / b.sentTo * 100) }}%)</span>
          </div>
        </div>

        <div v-if="b.status === 'draft'" class="wa-bc-draft-actions">
          <button class="btn btn-ghost btn-sm">Edit draft</button>
          <button class="btn btn-primary btn-sm" @click="b.status = 'sent'; b.sentTo = 1240; b.delivered = 1195; b.read = 0; b.date = 'Today'">
            <AppIcon name="megaphone" :size="13" /> Send now
          </button>
        </div>
      </div>

      <div v-if="broadcasts.length === 0" class="empty" style="padding:60px 0">
        <div class="empty-icon"><AppIcon name="megaphone" :size="24" /></div>
        <h4>No broadcasts yet</h4>
        <p>Reach all your WhatsApp customers at once with a broadcast message.</p>
        <button class="btn btn-primary" @click="openBroadcast">New broadcast</button>
      </div>
    </div>

    <!-- ── Broadcast compose modal ───────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="showBroadcastModal">
        <div class="modal-scrim" @click="showBroadcastModal = false" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:480px">
            <div class="between" style="margin-bottom:20px">
              <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">New Broadcast</h3>
              <button class="icon-btn" @click="showBroadcastModal = false"><AppIcon name="x" /></button>
            </div>

            <div class="col" style="gap:14px">
              <div>
                <label class="form-label">Title (internal)</label>
                <input v-model="broadcastForm.title" class="form-input" placeholder="e.g. Weekend Flash Sale" />
              </div>
              <div>
                <label class="form-label">Message</label>
                <textarea
                  v-model="broadcastForm.message"
                  class="form-input"
                  rows="5"
                  style="resize:vertical;font-family:inherit"
                  placeholder="Write your broadcast message…"
                />
              </div>
              <div class="wa-bc-info">
                <AppIcon name="users" :size="13" style="color:var(--muted)" />
                This will be sent to 1,240 WhatsApp contacts who have messaged your store.
              </div>
            </div>

            <div class="between" style="margin-top:24px;gap:10px">
              <button class="btn btn-ghost" @click="showBroadcastModal = false">Cancel</button>
              <button
                class="btn btn-primary"
                :disabled="!broadcastForm.title || !broadcastForm.message"
                @click="sendBroadcast"
              >
                <AppIcon name="megaphone" :size="15" /> Send broadcast
              </button>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

  </div>
</template>

<style scoped>
/* ── Tabs ─────────────────────────────────────────────────────────────────── */
.wa-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: var(--gap);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 4px;
  width: fit-content;
}

.wa-tab {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 18px;
  border-radius: calc(var(--r-lg) - 2px);
  border: none;
  background: none;
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--muted);
  font-family: inherit;
  position: relative;
  transition: all var(--t-fast);
}

.wa-tab:hover { color: var(--ink); background: var(--surface-2); }
.wa-tab.active { background: var(--accent); color: #fff; }

.wa-tab-badge {
  background: #dc2626;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  min-width: 16px;
  height: 16px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  padding: 0 4px;
}

.wa-tab.active .wa-tab-badge { background: rgba(255,255,255,.3); }

/* ── Connect state ────────────────────────────────────────────────────────── */
.wa-connect-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  text-align: center;
}

.wa-connect-icon {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: #dcfce7;
  display: grid;
  place-items: center;
  margin-bottom: 16px;
}

.wa-connect-steps {
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;
  width: 100%;
  max-width: 300px;
}

.wa-step {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  color: var(--muted);
  font-weight: 500;
}

.wa-step-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  display: grid;
  place-items: center;
  flex: 0 0 24px;
}

/* ── Customer Chats layout ───────────────────────────────────────────────── */
.wa-chat-root {
  display: flex;
  height: calc(100vh - 220px);
  min-height: 500px;
  background: var(--bg);
  border-radius: var(--r-xl);
  overflow: hidden;
  border: 1px solid var(--border);
}

.wa-chat-sidebar {
  width: 280px;
  flex: 0 0 280px;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  background: var(--surface);
  overflow: hidden;
}

.wa-chat-sidebar-head {
  padding: 14px;
  border-bottom: 1px solid var(--border-3);
}

.msg-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--surface-2);
  border: 1.5px solid var(--border);
  border-radius: 10px;
  padding: 0 12px;
  height: 36px;
}
.msg-search input { flex: 1; border: none; background: none; outline: none; font-size: 13px; color: var(--ink); font-family: inherit; }
.msg-search input::placeholder { color: var(--muted-2); }

.wa-chat-list { flex: 1; overflow-y: auto; }

.wa-chat-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  background: none;
  border: none;
  border-bottom: 1px solid var(--border-3);
  cursor: pointer;
  text-align: left;
  transition: background var(--t-fast);
  font-family: inherit;
}
.wa-chat-item:hover { background: var(--surface-2); }
.wa-chat-item.active { background: var(--green-50); border-left: 3px solid var(--accent); padding-left: 11px; }

.wa-av-wrap { position: relative; flex: 0 0 auto; }
.wa-online-pip {
  position: absolute;
  bottom: 1px;
  right: 1px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22c55e;
  border: 2px solid var(--surface);
}

.wa-cust-av {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 800;
}
.wa-cust-av.lg { width: 42px; height: 42px; font-size: 15px; }
.wa-cust-av.sm { width: 28px; height: 28px; font-size: 11px; flex: 0 0 28px; align-self: flex-end; }

.wa-cust-info { flex: 1; min-width: 0; }
.wa-cust-top { display: flex; justify-content: space-between; gap: 6px; margin-bottom: 3px; }
.wa-cust-name { font-size: 13.5px; font-weight: 700; color: var(--ink); }
.wa-cust-time { font-size: 11px; color: var(--muted-2); white-space: nowrap; }
.wa-cust-preview { display: flex; align-items: center; gap: 6px; }
.wa-cust-last { font-size: 12.5px; color: var(--muted); flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wa-unread {
  flex: 0 0 auto;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  background: #25D366;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
  padding: 0 4px;
}

.wa-chat-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.wa-chat-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  flex: 0 0 auto;
}

.wa-chat-cust-name { font-size: 15px; font-weight: 800; color: var(--ink); }
.wa-chat-cust-phone { font-size: 12px; color: var(--muted); font-weight: 500; }

.wa-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--bg);
}

.wa-msg-row { display: flex; align-items: flex-end; gap: 8px; }
.wa-msg-row.me { flex-direction: row-reverse; }

.wa-bubble-wrap { display: flex; flex-direction: column; max-width: 72%; }
.wa-msg-row.me .wa-bubble-wrap { align-items: flex-end; }

.wa-bubble {
  padding: 10px 14px;
  border-radius: 18px;
  font-size: 14px;
  line-height: 1.55;
  word-break: break-word;
}
.wa-bubble.cust { background: var(--surface); border: 1px solid var(--border-3); border-bottom-left-radius: 4px; color: var(--ink); }
.wa-bubble.me { background: #25D366; color: #fff; border-bottom-right-radius: 4px; }

.wa-msg-time { font-size: 11px; color: var(--muted-2); margin-top: 3px; padding: 0 2px; }

.wa-typing { display: flex; align-items: center; gap: 4px; padding: 12px 16px; }
.wa-typing span { width: 6px; height: 6px; border-radius: 50%; background: var(--muted-2); animation: bounce .9s infinite ease-in-out; }
.wa-typing span:nth-child(2) { animation-delay: .15s; }
.wa-typing span:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-6px); } }

.wa-chat-input-bar {
  flex: 0 0 auto;
  padding: 14px 20px;
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.wa-chat-input-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg);
  border: 1.5px solid var(--border);
  border-radius: 14px;
  padding: 6px 8px 6px 16px;
  transition: border-color var(--t-fast);
}
.wa-chat-input-wrap:focus-within { border-color: var(--accent); }
.wa-chat-input { flex: 1; border: none; background: none; outline: none; font-size: 14px; color: var(--ink); font-family: inherit; }
.wa-chat-input::placeholder { color: var(--muted-2); }

.msg-send-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  cursor: pointer;
  background: var(--accent);
  color: #fff;
  transition: background var(--t-fast), opacity var(--t-fast);
  flex: 0 0 36px;
}
.msg-send-btn:hover:not(:disabled) { background: var(--green-700); }
.msg-send-btn:disabled { opacity: .4; cursor: default; }

/* ── Broadcasts ────────────────────────────────────────────────────────────── */
.wa-broadcast-card {}

.wa-bc-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
.wa-bc-title { font-size: 15px; font-weight: 800; color: var(--ink); margin-bottom: 3px; }
.wa-bc-msg { font-size: 13.5px; color: var(--muted); line-height: 1.6; margin: 0 0 14px; }

.wa-bc-stats { display: flex; gap: 20px; flex-wrap: wrap; }
.wa-bc-stat { display: flex; align-items: center; gap: 5px; font-size: 12.5px; color: var(--muted); font-weight: 500; }

.wa-bc-draft-actions { display: flex; gap: 8px; }

.wa-bc-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--muted);
  background: var(--surface-2);
  padding: 8px 12px;
  border-radius: 8px;
}

/* ── Phone preview (from original) ───────────────────────────────────────── */
.wa-phone {
  background: #000;
  border-radius: 36px;
  padding: 16px;
  box-shadow: 0 24px 64px rgba(0,0,0,.3);
  width: 260px;
  flex: 0 0 260px;
  margin: 0 auto;
}

.wa-screen {
  background: #e5ddd5;
  border-radius: 24px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.wa-head {
  background: #075E54;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.wa-body { padding: 10px; display: flex; flex-direction: column; gap: 8px; max-height: 480px; overflow-y: auto; }

.wa-msg {
  padding: 7px 10px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.5;
  max-width: 80%;
  position: relative;
}

.wa-in { background: #fff; align-self: flex-start; border-bottom-left-radius: 2px; }
.wa-out { background: #dcf8c6; align-self: flex-end; border-bottom-right-radius: 2px; }
.wa-time { font-size: 9px; color: #999; text-align: right; margin-top: 3px; }

.wa-quick { display: flex; gap: 5px; flex-wrap: wrap; }
.wa-quick button {
  flex: 1;
  min-width: 80px;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 18px;
  padding: 5px 8px;
  font-size: 11px;
  color: #075E54;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.wa-card {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  width: 100%;
}

.ph-stripe {
  background: repeating-linear-gradient(135deg, #e2e8f0, #e2e8f0 4px, #f1f5f9 4px, #f1f5f9 12px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.lab { font-size: 10px; color: #94a3b8; font-weight: 600; letter-spacing: .05em; }

.badge { padding: 3px 10px; border-radius: 8px; font-size: 12px; font-weight: 700; }
</style>
