<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CURRENCIES } from '@/data'
import { CurrencyKey } from '@/composables/useCurrency'
import { BuyerStoreKey, OpenBuyerCartKey } from '@/composables/buyerKeys'
import { useAuth } from '@/composables/useAuth'
import api from '@/services/api'
import { notificationsService } from '@/services/notifications'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'

defineEmits<{ menu: [] }>()

const router   = useRouter()
const currency = inject(CurrencyKey)!
const store    = inject(BuyerStoreKey)!
const openCart = inject(OpenBuyerCartKey)!
const { session, logout: authLogout } = useAuth()

const userName  = computed(() => session.value?.name  ?? 'Customer')
const userEmail = computed(() => session.value?.email ?? '')
const userAvatar = computed(() => session.value?.avatar ?? 'https://i.pravatar.cc/80?img=5')

// ── Profile dropdown ─────────────────────────────────────────────────────
const profileOpen = ref(false)
const profileRef  = ref<HTMLElement | null>(null)

function toggleProfile() { profileOpen.value = !profileOpen.value; notifOpen.value = false }

async function logout() {
  profileOpen.value = false
  await authLogout()
  router.push('/login')
}

// ── Notifications panel ──────────────────────────────────────────────────
const notifOpen = ref(false)
const notifRef  = ref<HTMLElement | null>(null)

function toggleNotif() { notifOpen.value = !notifOpen.value; profileOpen.value = false }

const notifications = ref<Array<{ id: string; type: string; icon: string; tint: string; title: string; body: string; time: string; read: boolean }>>([])
const unreadCount   = ref(0)

function typeMeta(type: string) {
  const map: Record<string, { icon: string; tint: string }> = {
    ORDER:         { icon: 'box',     tint: 'blue'   },
    SHIPPED:       { icon: 'truck',   tint: 'teal'   },
    DELIVERED:     { icon: 'check',   tint: 'green'  },
    MESSAGE:       { icon: 'whatsapp',tint: 'teal'   },
    REVIEW:        { icon: 'star',    tint: 'gold'   },
    PAYMENT:       { icon: 'wallet',  tint: 'green'  },
    WITHDRAWAL:    { icon: 'wallet',  tint: 'violet' },
    REFERRAL:      { icon: 'gift',    tint: 'violet' },
    WELCOME:       { icon: 'smile',   tint: 'blue'   },
    KYC_STATUS:    { icon: 'shield',  tint: 'green'  },
    DISPUTE:       { icon: 'flag',    tint: 'rose'   },
  }
  return map[type] ?? { icon: 'bell', tint: 'slate' }
}

function fmtAgo(dateStr: string): string {
  const ms = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

async function fetchNotifications() {
  try {
    const { data } = await api.get('/notifications', { params: { limit: 30 } })
    const raw = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])
    notifications.value = raw.map((n: any) => {
      const meta = typeMeta(n.type)
      return {
        id: n.id,
        type: n.type?.toLowerCase() ?? 'info',
        icon: meta.icon, tint: meta.tint,
        title: n.title ?? 'Notification',
        body: n.body ?? '',
        time: fmtAgo(n.createdAt),
        read: n.isRead ?? false,
      }
    })
    unreadCount.value = notifications.value.filter(n => !n.read).length
  } catch {
    notifications.value = []
    unreadCount.value = 0
  }
}

async function markAllRead() {
  try {
    await notificationsService.markAllRead()
  } catch { /* ignore notification errors */ }
  notifications.value.forEach(n => n.read = true)
  unreadCount.value = 0
}

async function handleNotifClick(n: typeof notifications.value[0]) {
  if (!n.read) {
    try { await notificationsService.markRead(n.id) } catch { /* ignore notification errors */ }
  }
  n.read = true
  unreadCount.value = notifications.value.filter(x => !x.read).length
  notifOpen.value = false
  if (n.type === 'order' || n.type === 'shipped' || n.type === 'delivered') router.push('/buyer/orders')
  if (n.type === 'message') router.push('/buyer/messages')
  if (n.type === 'wallet' || n.type === 'payment' || n.type === 'withdrawal') router.push('/buyer/wallet')
}

// ── Search ───────────────────────────────────────────────────────────────
const searchQ = ref('')
function doSearch() {
  if (!searchQ.value.trim()) return
  router.push({ path: '/buyer/categories', query: { q: searchQ.value.trim() } })
  searchQ.value = ''
}

// ── Close on outside click ───────────────────────────────────────────────
function handleOutside(e: MouseEvent) {
  if (profileRef.value && !profileRef.value.contains(e.target as Node)) profileOpen.value = false
  if (notifRef.value   && !notifRef.value.contains(e.target as Node))   notifOpen.value = false
}

onMounted(async () => {
  await fetchNotifications()
  document.addEventListener('mousedown', handleOutside)
})
onUnmounted(() => document.removeEventListener('mousedown', handleOutside))

const TINT_BG: Record<string, [string, string]> = {
  blue:   ['#dbeafe', '#1d4ed8'],
  rose:   ['#fce7f3', '#be185d'],
  green:  ['#dcfce7', '#15803d'],
  gold:   ['#fef9c3', '#92400e'],
  violet: ['#ede9fe', '#6d28d9'],
  teal:   ['#ccfbf1', '#0f766e'],
  slate:  ['#f1f5f9', '#475569'],
}
</script>

<template>
  <header class="topbar" id="buyer-topbar">
    <!-- mobile menu -->
    <button class="icon-btn" style="display:none" id="buyerMenuBtn" @click="$emit('menu')">
      <AppIcon name="menu" />
    </button>

    <!-- Location -->
    <span class="loc-pill">
      <AppIcon name="map" :size="17" style="color:var(--accent)" />
      Accra, Ghana
      <AppIcon name="chevDown" :size="15" style="color:var(--muted)" />
    </span>

    <!-- Search -->
    <div class="search tb-search" style="flex:1;max-width:560px">
      <AppIcon name="search" :size="17" />
      <input
        v-model="searchQ"
        placeholder="Search for products, stores…"
        @keyup.enter="doSearch"
      />
      <button v-if="searchQ" class="tb-search-go" @click="doSearch">Go</button>
    </div>

    <div class="spacer" />

    <!-- Currency -->
    <div class="cur-switch">
      <button
        v-for="(c, code) in CURRENCIES"
        :key="code"
        :class="currency.code.value === code ? 'on' : ''"
        @click="currency.setCurrency(code as CurrencyCode)"
      >{{ c.label }}</button>
    </div>

    <!-- Cart -->
    <button class="icon-btn" style="position:relative" @click="openCart()">
      <AppIcon name="cart" />
      <span
        v-if="store.cartCount.value > 0"
        class="tb-badge"
      >{{ store.cartCount.value }}</span>
    </button>

    <!-- Notifications -->
    <div ref="notifRef" style="position:relative">
      <button class="icon-btn" style="position:relative" @click="toggleNotif">
        <AppIcon name="bell" />
        <span v-if="unreadCount > 0" class="tb-badge tb-badge-red">{{ unreadCount }}</span>
      </button>

      <!-- Notifications panel -->
      <Transition name="pop">
        <div v-if="notifOpen" class="tb-panel notif-panel">
          <div class="tb-panel-head">
            <span class="tb-panel-title">Notifications</span>
            <button v-if="unreadCount > 0" class="tb-link" @click="markAllRead">Mark all read</button>
          </div>

          <div class="notif-list">
            <button
              v-for="n in notifications"
              :key="n.id"
              class="notif-item"
              :class="{ unread: !n.read }"
              @click="handleNotifClick(n)"
            >
              <div
                class="notif-icon"
                :style="{ background: TINT_BG[n.tint]?.[0], color: TINT_BG[n.tint]?.[1] }"
              >
                <AppIcon :name="n.icon" :size="16" />
              </div>
              <div class="notif-body">
                <div class="notif-title">{{ n.title }}</div>
                <div class="notif-text">{{ n.body }}</div>
                <div class="notif-time">{{ n.time }}</div>
              </div>
              <span v-if="!n.read" class="notif-dot" />
            </button>
          </div>

          <div class="tb-panel-foot">
            <button class="tb-link" @click="notifOpen = false; router.push('/buyer/orders')">
              View all orders →
            </button>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Profile -->
    <div ref="profileRef" style="position:relative">
      <div class="profile-chip" @click="toggleProfile">
        <img class="av" :src="userAvatar" :alt="userName" />
        <div style="max-width:100px">
          <div class="nm">{{ userName }}</div>
          <div class="rl">Customer</div>
        </div>
        <AppIcon name="chevDown" :size="16" style="color:var(--muted);transition:transform .2s" :style="profileOpen ? 'transform:rotate(180deg)' : ''" />
      </div>

      <!-- Profile dropdown -->
      <Transition name="pop">
        <div v-if="profileOpen" class="tb-panel profile-panel">
          <!-- User info -->
          <div class="prof-head">
            <img class="prof-av" :src="userAvatar" :alt="userName" />
            <div>
              <div class="prof-name">{{ userName }}</div>
              <div class="prof-email">{{ userEmail }}</div>
              <span class="prof-badge">Customer</span>
            </div>
          </div>

          <div class="tb-divider" />

          <!-- Menu items -->
          <button class="prof-item" @click="profileOpen = false; router.push('/buyer/settings')">
            <AppIcon name="settings" :size="16" />
            <span>Account settings</span>
          </button>
          <button class="prof-item" @click="profileOpen = false; router.push('/buyer/orders')">
            <AppIcon name="box" :size="16" />
            <span>My orders</span>
          </button>
          <button class="prof-item" @click="profileOpen = false; router.push('/buyer/addresses')">
            <AppIcon name="map" :size="16" />
            <span>Saved addresses</span>
          </button>
          <button class="prof-item" @click="profileOpen = false; router.push('/buyer/wallet')">
            <AppIcon name="wallet" :size="16" />
            <span>My wallet</span>
          </button>
          <button class="prof-item" @click="profileOpen = false; router.push('/buyer/help')">
            <AppIcon name="help" :size="16" />
            <span>Help & support</span>
          </button>

          <div class="tb-divider" />

          <button class="prof-item prof-logout" @click="logout">
            <AppIcon name="x" :size="16" />
            <span>Sign out</span>
          </button>
        </div>
      </Transition>
    </div>

    <NotificationBell />

    <!-- Profile -->
    <ProfileMenu role-label="Customer" />
  </header>
</template>

<style scoped>
/* ── Topbar search ───────────────────────────────────────────────────────── */
.tb-search { position: relative; }
.tb-search-go {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: background var(--t-fast);
}
.tb-search-go:hover { background: var(--green-700); }

/* ── Badge ───────────────────────────────────────────────────────────────── */
.tb-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  background: var(--accent);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
  display: grid;
  place-items: center;
  padding: 0 4px;
  border: 2px solid var(--bg);
}
.tb-badge-red { background: #dc2626; }

/* ── Shared panel styles ─────────────────────────────────────────────────── */
.tb-panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-xl);
  box-shadow: 0 16px 48px rgba(0,0,0,.14);
  z-index: 200;
  overflow: hidden;
}

.tb-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
  border-bottom: 1px solid var(--border-3);
}

.tb-panel-title { font-size: 15px; font-weight: 800; color: var(--ink); }

.tb-link {
  background: none;
  border: none;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--accent);
  cursor: pointer;
  font-family: inherit;
  padding: 0;
}

.tb-divider { height: 1px; background: var(--border-3); margin: 4px 0; }

.tb-panel-foot {
  padding: 10px 16px;
  border-top: 1px solid var(--border-3);
  text-align: center;
}

/* ── Notifications panel ─────────────────────────────────────────────────── */
.notif-panel { width: 340px; }

.notif-list {
  max-height: 360px;
  overflow-y: auto;
}

.notif-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 12px 16px;
  background: none;
  border: none;
  border-bottom: 1px solid var(--border-3);
  cursor: pointer;
  text-align: left;
  transition: background var(--t-fast);
  font-family: inherit;
  position: relative;
}

.notif-item:hover { background: var(--surface-2); }
.notif-item.unread { background: var(--green-50); }
.notif-item.unread:hover { background: #d1fae5; }

.notif-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  flex: 0 0 36px;
  display: grid;
  place-items: center;
}

.notif-body { flex: 1; min-width: 0; }
.notif-title { font-size: 13.5px; font-weight: 700; color: var(--ink); margin-bottom: 2px; }
.notif-text  { font-size: 12.5px; color: var(--muted); line-height: 1.45; margin-bottom: 4px; }
.notif-time  { font-size: 11px; color: var(--muted-2); font-weight: 500; }

.notif-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  flex: 0 0 8px;
  margin-top: 4px;
}

/* ── Profile panel ───────────────────────────────────────────────────────── */
.profile-panel { width: 260px; padding: 6px 0; }

.prof-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
}

.prof-av {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
  flex: 0 0 44px;
  border: 2px solid var(--border);
}

.prof-name  { font-size: 14px; font-weight: 800; color: var(--ink); margin-bottom: 1px; }
.prof-email { font-size: 11.5px; color: var(--muted); margin-bottom: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px; }

.prof-badge {
  display: inline-block;
  background: var(--green-50);
  color: var(--accent);
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
}

.prof-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 16px;
  background: none;
  border: none;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-2);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background var(--t-fast), color var(--t-fast);
  border-radius: 0;
}

.prof-item:hover { background: var(--surface-2); color: var(--ink); }

.prof-logout { color: #dc2626; }
.prof-logout:hover { background: #fef2f2; color: #b91c1c; }

/* ── Transition ──────────────────────────────────────────────────────────── */
.pop-enter-active,
.pop-leave-active { transition: opacity .15s ease, transform .15s ease; }
.pop-enter-from,
.pop-leave-to     { opacity: 0; transform: translateY(-6px) scale(.97); }

.loc-pill {
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 7px;
  font-weight: 700;
  font-size: 14.5px;
  color: var(--ink);
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 10px;
  transition: background var(--t-fast);
}
.loc-pill:hover { background: var(--surface-2); }
</style>
