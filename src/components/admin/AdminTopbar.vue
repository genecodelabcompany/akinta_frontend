<script setup lang="ts">
import { computed, inject } from 'vue'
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

    <div class="search" style="min-width:300px">
      <AppIcon name="search" :size="17" />
      <input placeholder="Search anything…" />
    </div>

    <div class="cur-switch">
      <button
        v-for="(c, code) in CURRENCIES"
        :key="code"
        :class="currency.code.value === code ? 'on' : ''"
        @click="currency.setCurrency(code as CurrencyCode)"
      >{{ c.label }}</button>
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
