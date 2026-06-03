<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ROUTE_META_LOGISTICS } from '@/data/logistics'
import { useAuth } from '@/composables/useAuth'
import AppIcon from '@/components/AppIcon.vue'

defineEmits<{ menu: [] }>()

const route   = useRoute()
const router  = useRouter()
const { session, logout: authLogout } = useAuth()

const segment    = computed(() => route.path.split('/').slice(-1)[0] ?? 'dashboard')
const meta       = computed(() => ROUTE_META_LOGISTICS[segment.value] ?? ['Dashboard', ''])
const userName   = computed(() => session.value?.name   ?? 'Rider')
const userAvatar = computed(() => session.value?.avatar ?? 'https://i.pravatar.cc/80?img=1')

async function logout() {
  await authLogout()
  router.push('/login')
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

    <div style="display:flex;align-items:center;gap:12px;padding:0 16px;border-right:1px solid var(--border)">
      <div style="text-align:right">
        <div style="font-size:12px;color:var(--muted);font-weight:500">Status</div>
        <div style="font-size:13.5px;color:#22C55E;font-weight:700">Online</div>
      </div>
      <button class="icon-btn" style="color:#22C55E"><AppIcon name="radio" :size="18" /></button>
    </div>

    <button class="icon-btn">
      <AppIcon name="bell" />
      <span class="dot">3</span>
    </button>

    <div class="profile-chip" @click="logout" title="Click to logout">
      <img class="av" :src="userAvatar" :alt="userName" />
      <div>
        <div class="nm">{{ userName }}</div>
        <div class="rl">Rider</div>
      </div>
      <AppIcon name="chevDown" :size="16" style="color:var(--muted)" />
    </div>
  </header>
</template>
