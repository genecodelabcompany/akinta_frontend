<script setup lang="ts">
import { inject } from 'vue'
import { CURRENCIES } from '@/data'
import { CurrencyKey } from '@/composables/useCurrency'
import { useAuth } from '@/composables/useAuth'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'
import NotificationBell from '@/components/NotificationBell.vue'
import ProfileMenu from '@/components/ProfileMenu.vue'

defineEmits<{ menu: [] }>()

const currency = inject(CurrencyKey)!
const { session } = useAuth()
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

    <NotificationBell />

    <ProfileMenu />
  </header>
</template>
