<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CURRENCIES } from '@/data'
import { ROUTE_META } from '@/data/admin'
import { CurrencyKey } from '@/composables/useCurrency'
import { useAuth } from '@/composables/useAuth'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'

defineEmits<{ menu: [] }>()

const route    = useRoute()
const router   = useRouter()
const currency = inject(CurrencyKey)!
const { session, logout: authLogout } = useAuth()

const segment    = computed(() => route.path.split('/').slice(-1)[0] ?? 'dashboard')
const meta       = computed(() => ROUTE_META[segment.value] ?? ['Dashboard', ''])
const userName   = computed(() => session.value?.name   ?? 'Admin')
const userEmail  = computed(() => session.value?.email  ?? '')
const userAvatar = computed(() => session.value?.avatar ?? 'https://i.pravatar.cc/80?img=8')

// ── Search ─────────────────────────────────────────────────────────────────
const searchQ = ref('')
const SEARCH_ROUTES: Record<string, string> = {
  seller: '/admin/sellers', customer: '/admin/customers', order: '/admin/orders',
  dispute: '/admin/disputes', escrow: '/admin/escrow', transaction: '/admin/transactions',
}
function doSearch() {
  if (!searchQ.value.trim()) return
  const q = searchQ.value.toLowerCase()
  const hit = Object.keys(SEARCH_ROUTES).find(k => q.includes(k))
  router.push(hit ? SEARCH_ROUTES[hit] : '/admin/dashboard')
  searchQ.value = ''
}

// ── Profile dropdown ──────────────────────────────────────────────────────
const profileOpen = ref(false)
const profileRef  = ref<HTMLElement | null>(null)
function toggleProfile() { profileOpen.value = !profileOpen.value; notifOpen.value = false }
async function logout() { profileOpen.value = false; await authLogout(); router.push('/login') }

// ── Notifications ─────────────────────────────────────────────────────────
const notifOpen = ref(false)
const notifRef  = ref<HTMLElement | null>(null)
function toggleNotif() { notifOpen.value = !notifOpen.value; profileOpen.value = false }

const notifications = ref([
  { id: 'n1', type: 'seller',  icon: 'users',   tint: 'blue',   title: 'New seller application',    body: 'Boss Wear GH applied for verified seller status',  time: '3 min ago',  read: false },
  { id: 'n2', type: 'dispute', icon: 'shield',  tint: 'rose',   title: 'Dispute raised',             body: 'Order #KNT12338 — buyer claims item not received', time: '21 min ago', read: false },
  { id: 'n3', type: 'txn',     icon: 'dollar',  tint: 'green',  title: 'Large transaction flagged',  body: 'GHS 12,400 single escrow hold by Selina Stores',  time: '1 hr ago',   read: false },
  { id: 'n4', type: 'seller',  icon: 'check',   tint: 'teal',   title: 'Seller verified',            body: 'Top Notch Phones verification approved',           time: '2 hr ago',   read: false },
  { id: 'n5', type: 'system',  icon: 'server',  tint: 'slate',  title: 'System alert',               body: 'Payment gateway latency spike — resolved at 14:22', time: 'Yesterday',  read: false },
  { id: 'n6', type: 'txn',     icon: 'wallet',  tint: 'violet', title: 'Withdrawal processed',       body: 'Boss Wear GH withdrew GHS 4,800 via MoMo',         time: 'Yesterday',  read: true  },
  { id: 'n7', type: 'dispute', icon: 'check',   tint: 'green',  title: 'Dispute resolved',           body: 'Dispute on #KNT12290 closed — refund issued',      time: '2 days ago', read: true  },
  { id: 'n8', type: 'seller',  icon: 'users',   tint: 'gold',   title: 'New seller joined',          body: 'Manny Mart completed seller onboarding',           time: '2 days ago', read: true  },
])

const unreadCount = computed(() => notifications.value.filter(n => !n.read).length)
function markAllRead() { notifications.value.forEach(n => n.read = true) }
function handleNotifClick(n: typeof notifications.value[0]) {
  n.read = true; notifOpen.value = false
  if (n.type === 'seller')  router.push('/admin/sellers')
  if (n.type === 'dispute') router.push('/admin/disputes')
  if (n.type === 'txn')     router.push('/admin/transactions')
}

function handleOutside(e: MouseEvent) {
  if (profileRef.value && !profileRef.value.contains(e.target as Node)) profileOpen.value = false
  if (notifRef.value   && !notifRef.value.contains(e.target as Node))   notifOpen.value = false
}
onMounted(()  => document.addEventListener('mousedown', handleOutside))
onUnmounted(() => document.removeEventListener('mousedown', handleOutside))

const TINT_BG: Record<string, [string,string]> = {
  blue:['#dbeafe','#1d4ed8'], rose:['#fce7f3','#be185d'], green:['#dcfce7','#15803d'],
  gold:['#fef9c3','#92400e'], violet:['#ede9fe','#6d28d9'], teal:['#ccfbf1','#0f766e'], slate:['#f1f5f9','#475569'],
}
</script>

<template>
  <header class="topbar" id="admin-topbar">
    <button class="icon-btn" id="adminMenuBtn" style="display:none" @click="$emit('menu')">
      <AppIcon name="menu" />
    </button>

    <div>
      <div class="welcome-title" style="font-size:21px">{{ meta[0] }}</div>
      <div class="welcome-sub">{{ meta[1] }}</div>
    </div>
    <div class="spacer" />

    <!-- Search -->
    <div class="search" style="min-width:280px;position:relative">
      <AppIcon name="search" :size="17" />
      <input v-model="searchQ" placeholder="Search sellers, orders, disputes…" @keyup.enter="doSearch" />
      <button v-if="searchQ" class="tb-search-go" @click="doSearch">Go</button>
    </div>

    <!-- Currency -->
    <div class="cur-switch">
      <button v-for="(c, code) in CURRENCIES" :key="code"
        :class="currency.code.value === code ? 'on' : ''"
        @click="currency.setCurrency(code as CurrencyCode)">{{ c.label }}</button>
    </div>

    <!-- Bell -->
    <div ref="notifRef" style="position:relative">
      <button class="icon-btn" style="position:relative" @click="toggleNotif">
        <AppIcon name="bell" />
        <span v-if="unreadCount > 0" class="tb-badge tb-badge-red">{{ unreadCount }}</span>
      </button>
      <Transition name="pop">
        <div v-if="notifOpen" class="tb-panel" style="width:340px;right:0;top:calc(100% + 10px)">
          <div class="tb-panel-head">
            <span class="tb-panel-title">Notifications</span>
            <button v-if="unreadCount > 0" class="tb-link" @click="markAllRead">Mark all read</button>
          </div>
          <div style="max-height:360px;overflow-y:auto">
            <button v-for="n in notifications" :key="n.id" class="notif-item" :class="{unread:!n.read}" @click="handleNotifClick(n)">
              <div class="notif-icon" :style="{background:TINT_BG[n.tint]?.[0],color:TINT_BG[n.tint]?.[1]}">
                <AppIcon :name="n.icon" :size="15" />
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
            <button class="tb-link" @click="notifOpen=false;router.push('/admin/dashboard')">Go to dashboard →</button>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Profile -->
    <div ref="profileRef" style="position:relative">
      <div class="profile-chip" @click="toggleProfile">
        <img class="av" :src="userAvatar" :alt="userName" />
        <div>
          <div class="nm">{{ userName }}</div>
          <div class="rl">Super Admin</div>
        </div>
        <AppIcon name="chevDown" :size="16" :style="{color:'var(--muted)',transform:profileOpen?'rotate(180deg)':'',transition:'transform .2s'}" />
      </div>
      <Transition name="pop">
        <div v-if="profileOpen" class="tb-panel prof-panel">
          <div class="prof-head">
            <img class="prof-av" :src="userAvatar" :alt="userName" />
            <div>
              <div class="prof-name">{{ userName }}</div>
              <div class="prof-email">{{ userEmail }}</div>
              <span class="prof-badge" style="background:#fef3c7;color:#92400e">Super Admin</span>
            </div>
          </div>
          <div class="tb-divider" />
          <button class="prof-item" @click="profileOpen=false;router.push('/admin/dashboard')"><AppIcon name="home" :size="15" /><span>Dashboard</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/admin/sellers')"><AppIcon name="users" :size="15" /><span>Sellers</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/admin/analytics')"><AppIcon name="chart" :size="15" /><span>Analytics</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/admin/settings')"><AppIcon name="settings" :size="15" /><span>Settings</span></button>
          <div class="tb-divider" />
          <button class="prof-item prof-logout" @click="logout"><AppIcon name="x" :size="15" /><span>Sign out</span></button>
        </div>
      </Transition>
    </div>
  </header>
</template>

<style scoped>
.tb-search-go { position:absolute;right:8px;top:50%;transform:translateY(-50%);background:var(--accent);color:#fff;border:none;border-radius:7px;padding:4px 11px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit; }
.tb-badge { position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;border-radius:9px;background:var(--accent);color:#fff;font-size:10.5px;font-weight:700;display:grid;place-items:center;padding:0 4px;border:2px solid var(--bg); }
.tb-badge-red { background:#dc2626; }
.tb-panel { position:absolute;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-xl);box-shadow:0 16px 48px rgba(0,0,0,.14);z-index:200;overflow:hidden; }
.tb-panel-head { display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid var(--border-3); }
.tb-panel-title { font-size:15px;font-weight:800;color:var(--ink); }
.tb-link { background:none;border:none;font-size:12.5px;font-weight:700;color:var(--accent);cursor:pointer;font-family:inherit;padding:0; }
.tb-divider { height:1px;background:var(--border-3);margin:4px 0; }
.tb-panel-foot { padding:10px 16px;border-top:1px solid var(--border-3);text-align:center; }
.notif-item { display:flex;align-items:flex-start;gap:10px;width:100%;padding:11px 16px;background:none;border:none;border-bottom:1px solid var(--border-3);cursor:pointer;text-align:left;transition:background var(--t-fast);font-family:inherit; }
.notif-item:hover { background:var(--surface-2); }
.notif-item.unread { background:#f0f9ff; }
.notif-icon { width:34px;height:34px;border-radius:9px;flex:0 0 34px;display:grid;place-items:center; }
.notif-body { flex:1;min-width:0; }
.notif-title { font-size:13px;font-weight:700;color:var(--ink);margin-bottom:2px; }
.notif-text  { font-size:12px;color:var(--muted);line-height:1.4;margin-bottom:3px; }
.notif-time  { font-size:11px;color:var(--muted-2); }
.notif-dot { width:7px;height:7px;border-radius:50%;background:#3b82f6;flex:0 0 7px;margin-top:3px; }
.prof-panel { width:250px;right:0;top:calc(100% + 10px);padding:6px 0; }
.prof-head { display:flex;align-items:center;gap:11px;padding:14px 16px; }
.prof-av { width:42px;height:42px;border-radius:50%;object-fit:cover;flex:0 0 42px;border:2px solid var(--border); }
.prof-name { font-size:14px;font-weight:800;color:var(--ink);margin-bottom:1px; }
.prof-email { font-size:11px;color:var(--muted);margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px; }
.prof-badge { display:inline-block;font-size:10px;font-weight:700;padding:2px 7px;border-radius:5px; }
.prof-item { display:flex;align-items:center;gap:10px;width:100%;padding:9px 16px;background:none;border:none;font-size:13.5px;font-weight:600;color:var(--ink-2);cursor:pointer;text-align:left;font-family:inherit;transition:background var(--t-fast); }
.prof-item:hover { background:var(--surface-2);color:var(--ink); }
.prof-logout { color:#dc2626; }
.prof-logout:hover { background:#fef2f2;color:#b91c1c; }
.pop-enter-active,.pop-leave-active { transition:opacity .15s,transform .15s; }
.pop-enter-from,.pop-leave-to { opacity:0;transform:translateY(-6px) scale(.97); }
</style>
