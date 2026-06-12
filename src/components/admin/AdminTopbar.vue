<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRoute } from 'vue-router'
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

    <NotificationBell />

    <ProfileMenu role-label="Super Admin" />
  </header>
</template>
