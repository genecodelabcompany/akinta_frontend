<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CURRENCIES } from '@/data'
import { ROUTE_META } from '@/data/admin'
import { CurrencyKey } from '@/composables/useCurrency'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'
import NotificationBell from '@/components/NotificationBell.vue'
import ProfileMenu from '@/components/ProfileMenu.vue'

defineEmits<{ menu: [] }>()

const route    = useRoute()
const currency = inject(CurrencyKey)!

const segment  = computed(() => route.path.split('/').slice(-1)[0] ?? 'dashboard')
const meta     = computed(() => ROUTE_META[segment.value] ?? ['Dashboard', ''])
const userName = computed(() => session.value?.name   ?? 'Admin')
const userAvatar = computed(() => session.value?.avatar ?? 'https://i.pravatar.cc/80?img=8')

async function logout() {
  await authLogout()
  router.push('/login')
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

    <button class="icon-btn">
      <AppIcon name="bell" />
      <span class="dot">8</span>
    </button>

    <div class="profile-chip" @click="logout" title="Click to logout">
      <img class="av" :src="userAvatar" :alt="userName" />
      <div>
        <div class="nm">{{ userName }}</div>
        <div class="rl">Super Admin</div>
      </div>
      <AppIcon name="chevDown" :size="16" style="color:var(--muted)" />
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
