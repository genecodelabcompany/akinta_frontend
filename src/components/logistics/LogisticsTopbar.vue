<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ROUTE_META_LOGISTICS } from '@/data/logistics'
import { useAuth } from '@/composables/useAuth'
import { notificationsService } from '@/services/notifications'
import AppIcon from '@/components/AppIcon.vue'

defineEmits<{ menu: [] }>()

const route   = useRoute()
const router  = useRouter()
const { session, logout: authLogout } = useAuth()

const segment    = computed(() => route.path.split('/').slice(-1)[0] ?? 'dashboard')
const meta       = computed(() => ROUTE_META_LOGISTICS[segment.value] ?? ['Dashboard', ''])
const userName   = computed(() => session.value?.name   ?? 'Rider')
const userEmail  = computed(() => session.value?.email  ?? '')
const userAvatar = computed(() => session.value?.avatar ?? 'https://i.pravatar.cc/80?img=1')

// ── Online status toggle ──────────────────────────────────────────────────
const isOnline = ref(true)

// ── Profile dropdown ──────────────────────────────────────────────────────
const profileOpen = ref(false)
const profileRef  = ref<HTMLElement | null>(null)
function toggleProfile() { profileOpen.value = !profileOpen.value; notifOpen.value = false }
async function logout() { profileOpen.value = false; await authLogout(); router.push('/login') }

// ── Notifications ─────────────────────────────────────────────────────────
const notifOpen = ref(false)
const notifRef  = ref<HTMLElement | null>(null)
function toggleNotif() { notifOpen.value = !notifOpen.value; profileOpen.value = false }

const notifications = ref<Array<{ id: string; type: string; icon: string; tint: string; title: string; body: string; time: string; read: boolean }>>([])

const unreadCount = computed(() => notifications.value.filter(n => !n.read).length)
function typeMeta(type: string) {
  const map: Record<string, { icon: string; tint: string }> = {
    ORDER: { icon: 'box', tint: 'blue' },
    SHIPPED: { icon: 'truck', tint: 'teal' },
    DELIVERED: { icon: 'check', tint: 'green' },
    PAYMENT: { icon: 'wallet', tint: 'green' },
    WITHDRAWAL: { icon: 'wallet', tint: 'violet' },
    MESSAGE: { icon: 'whatsapp', tint: 'teal' },
  }
  return map[type] ?? { icon: 'bell', tint: 'slate' }
}
function fmtAgo(date: string) {
  const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}
async function loadNotifications() {
  try {
    const entries = (await notificationsService.list()) || []
    notifications.value = entries.map((n: any) => ({
      id: n.id,
      type: String(n.type || '').toUpperCase(),
      ...typeMeta(String(n.type || '').toUpperCase()),
      title: n.title ?? 'Notification',
      body: n.body ?? '',
      time: fmtAgo(n.createdAt),
      read: Boolean(n.isRead),
    }))
  } catch { notifications.value = [] }
}
async function markAllRead() {
  try { await notificationsService.markAllRead() } catch { /* ignore notification errors */ }
  notifications.value.forEach(n => n.read = true)
}
async function handleNotifClick(n: typeof notifications.value[0]) {
  if (!n.read) {
    try { await notificationsService.markRead(n.id) } catch { /* ignore notification errors */ }
  }
  n.read = true; notifOpen.value = false
  if (['ORDER', 'SHIPPED', 'DELIVERED', 'JOB'].includes(n.type)) router.push('/logistics/jobs')
  if (['PAYMENT', 'WITHDRAWAL'].includes(n.type)) router.push('/logistics/earnings')
}

function handleOutside(e: MouseEvent) {
  if (profileRef.value && !profileRef.value.contains(e.target as Node)) profileOpen.value = false
  if (notifRef.value   && !notifRef.value.contains(e.target as Node))   notifOpen.value = false
}
onMounted(async () => {
  await loadNotifications()
  document.addEventListener('mousedown', handleOutside)
})
onUnmounted(() => document.removeEventListener('mousedown', handleOutside))

const TINT_BG: Record<string,[string,string]> = {
  blue:['#dbeafe','#1d4ed8'], rose:['#fce7f3','#be185d'], green:['#dcfce7','#15803d'],
  gold:['#fef9c3','#92400e'], violet:['#ede9fe','#6d28d9'], teal:['#ccfbf1','#0f766e'], slate:['#f1f5f9','#475569'],
}
</script>

<template>
  <header class="topbar" id="logistics-topbar">
    <button class="icon-btn" id="logisticsMenuBtn" style="display:none" @click="$emit('menu')">
      <AppIcon name="menu" />
    </button>

    <div>
      <div class="welcome-title" style="font-size:21px">{{ meta[0] }}</div>
      <div class="welcome-sub">{{ meta[1] }}</div>
    </div>
    <div class="spacer" />

    <!-- Online status toggle -->
    <div class="status-pill" :class="isOnline ? 'online' : 'offline'" @click="isOnline = !isOnline">
      <span class="status-dot" />
      {{ isOnline ? 'Online' : 'Offline' }}
    </div>

    <!-- Bell -->
    <div ref="notifRef" style="position:relative">
      <button class="icon-btn" style="position:relative" @click="toggleNotif">
        <AppIcon name="bell" />
        <span v-if="unreadCount > 0" class="tb-badge tb-badge-red">{{ unreadCount }}</span>
      </button>
      <Transition name="pop">
        <div v-if="notifOpen" class="tb-panel" style="width:320px;right:0;top:calc(100% + 10px)">
          <div class="tb-panel-head">
            <span class="tb-panel-title">Notifications</span>
            <button v-if="unreadCount > 0" class="tb-link" @click="markAllRead">Mark all read</button>
          </div>
          <div style="max-height:340px;overflow-y:auto">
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
            <button class="tb-link" @click="notifOpen=false;router.push('/logistics/jobs')">View all jobs →</button>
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
          <div class="rl">Rider</div>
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
              <span class="prof-badge" :style="isOnline?'background:#dcfce7;color:#15803d':'background:#f1f5f9;color:#475569'">
                {{ isOnline ? '● Online' : '○ Offline' }}
              </span>
            </div>
          </div>
          <div class="tb-divider" />
          <button class="prof-item" @click="profileOpen=false;router.push('/logistics/dashboard')"><AppIcon name="home" :size="15" /><span>Dashboard</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/logistics/jobs')"><AppIcon name="truck" :size="15" /><span>My jobs</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/logistics/earnings')"><AppIcon name="wallet" :size="15" /><span>Earnings</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/logistics/settings')"><AppIcon name="settings" :size="15" /><span>Settings</span></button>
          <button class="prof-item" @click="profileOpen=false;router.push('/logistics/support')"><AppIcon name="help" :size="15" /><span>Help & support</span></button>
          <div class="tb-divider" />
          <button class="prof-item prof-logout" @click="logout"><AppIcon name="x" :size="15" /><span>Sign out</span></button>
        </div>
      </Transition>
    </div>

    <NotificationBell />

    <ProfileMenu role-label="Rider" />
  </header>
</template>

<style scoped>
.status-pill { display:flex;align-items:center;gap:7px;padding:7px 14px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;border:1.5px solid;transition:all var(--t-fast);user-select:none; }
.status-pill.online  { background:#dcfce7;color:#15803d;border-color:#bbf7d0; }
.status-pill.offline { background:#f1f5f9;color:#475569;border-color:#e2e8f0; }
.status-dot { width:8px;height:8px;border-radius:50%;flex:0 0 8px; }
.status-pill.online  .status-dot { background:#22c55e;animation:pulse 2s infinite; }
.status-pill.offline .status-dot { background:#94a3b8; }
@keyframes pulse { 0%,100%{opacity:1}50%{opacity:.4} }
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
.notif-item.unread { background:var(--green-50); }
.notif-icon { width:34px;height:34px;border-radius:9px;flex:0 0 34px;display:grid;place-items:center; }
.notif-body { flex:1;min-width:0; }
.notif-title { font-size:13px;font-weight:700;color:var(--ink);margin-bottom:2px; }
.notif-text  { font-size:12px;color:var(--muted);line-height:1.4;margin-bottom:3px; }
.notif-time  { font-size:11px;color:var(--muted-2); }
.notif-dot { width:7px;height:7px;border-radius:50%;background:var(--accent);flex:0 0 7px;margin-top:3px; }
.prof-panel { width:252px;right:0;top:calc(100% + 10px);padding:6px 0; }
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
