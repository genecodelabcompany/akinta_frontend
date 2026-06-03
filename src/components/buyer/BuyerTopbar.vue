<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CURRENCIES } from '@/data'
import { CurrencyKey } from '@/composables/useCurrency'
import { BuyerStoreKey, OpenBuyerCartKey } from '@/composables/buyerKeys'
import { useAuth } from '@/composables/useAuth'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'

defineEmits<{ menu: [] }>()

const router   = useRouter()
const currency = inject(CurrencyKey)!
const store    = inject(BuyerStoreKey)!
const openCart = inject(OpenBuyerCartKey)!
const { session, logout: authLogout } = useAuth()

const userName   = computed(() => session.value?.name   ?? 'Customer')
const userAvatar = computed(() => session.value?.avatar ?? 'https://i.pravatar.cc/80?img=5')

async function logout() {
  await authLogout()
  router.push('/login')
}
</script>

<template>
  <header class="topbar" id="buyer-topbar">
    <!-- mobile menu -->
    <button class="icon-btn" style="display:none" id="buyerMenuBtn" @click="$emit('menu')">
      <AppIcon name="menu" />
    </button>

    <!-- Location -->
    <span class="loc-pill" style="white-space:nowrap;display:flex;align-items:center;gap:7px;font-weight:700;font-size:14.5px;color:var(--ink)">
      <AppIcon name="map" :size="17" style="color:var(--accent)" />
      Accra, Ghana
      <AppIcon name="chevDown" :size="15" style="color:var(--muted)" />
    </span>

    <!-- Search -->
    <div class="search" style="flex:1;max-width:560px">
      <AppIcon name="search" :size="17" />
      <input placeholder="Search for products, stores…" />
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
        style="position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;border-radius:9px;background:var(--accent);color:#fff;font-size:10.5px;font-weight:700;display:grid;place-items:center;padding:0 4px;border:2px solid var(--bg)"
      >{{ store.cartCount.value }}</span>
    </button>

    <!-- Bell -->
    <button class="icon-btn">
      <AppIcon name="bell" />
      <span class="dot">5</span>
    </button>

    <!-- Profile -->
    <div class="profile-chip" @click="logout" title="Click to logout">
      <img class="av" :src="userAvatar" :alt="userName" />
      <div style="max-width:100px">
        <div class="nm">{{ userName }}</div>
        <div class="rl">Customer</div>
      </div>
      <AppIcon name="chevDown" :size="16" style="color:var(--muted)" />
    </div>
  </header>
</template>
