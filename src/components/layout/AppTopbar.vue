<script setup lang="ts">
import { inject } from 'vue'
import { useRouter } from 'vue-router'
import { CURRENCIES } from '@/data'
import { CurrencyKey } from '@/composables/useCurrency'
import { useAuth } from '@/composables/useAuth'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'

defineEmits<{ menu: [] }>()

const router = useRouter()
const currency = inject(CurrencyKey)!
const { session, logout: authLogout } = useAuth()

const ROLE_LABELS: Record<string, string> = {
  buyer: 'Customer', seller: 'Seller', rider: 'Rider', admin: 'Admin',
}

async function logout() {
  await authLogout()
  router.push('/login')
}
</script>

<template>
  <header class="topbar" id="topbar">
    <button class="icon-btn" style="display:none" id="menuBtn" @click="$emit('menu')">
      <AppIcon name="menu" />
    </button>
    <div>
      <div class="welcome-sub">Welcome back,</div>
      <div class="welcome-title">{{ session?.name ?? 'Seller' }} 👋</div>
    </div>
    <div class="spacer" />

    <div class="cur-switch" title="Display currency">
      <button
        v-for="(c, code) in CURRENCIES"
        :key="code"
        :class="currency.code.value === code ? 'on' : ''"
        @click="currency.setCurrency(code as CurrencyCode)"
      >{{ c.label }}</button>
    </div>

    <button class="btn btn-ghost" style="gap:8px">
      <AppIcon name="external" :size="16" /> Visit Store
    </button>

    <button class="icon-btn">
      <AppIcon name="bell" />
      <span class="dot">3</span>
    </button>

    <div class="profile-chip" @click="logout" title="Click to logout">
      <img class="av" :src="session?.avatar ?? 'https://i.pravatar.cc/80?img=12'" :alt="session?.name ?? 'User'" />
      <div>
        <div class="nm">{{ session?.name ?? 'Seller' }}</div>
        <div class="rl">{{ ROLE_LABELS[session?.role ?? ''] ?? 'Seller' }}</div>
      </div>
      <AppIcon name="chevDown" :size="16" style="color:var(--muted)" />
    </div>
  </header>
</template>
