<script setup lang="ts">
import { inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { buyerNavItems, buyerNavFootItems } from '@/data/buyer'
import { BuyerStoreKey, OpenBuyerCartKey } from '@/composables/buyerKeys'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const route  = useRoute()
const router = useRouter()
const store  = inject(BuyerStoreKey)!
const openCart = inject(OpenBuyerCartKey)!

const isActive = (path: string) => route.path === path

async function navigate(path: string) {
  await router.push(path)
}
</script>

<template>
  <aside :class="['sidebar', open ? 'open' : '']">
    <div class="brand">
      <KintaLogo :size="34" />
    </div>

    <nav class="nav">
      <button
        v-for="n in buyerNavItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="19" />
        <span>{{ n.label }}</span>
        <span v-if="n.badge" class="nav-badge">{{ n.badge }}</span>
      </button>

      <div class="nav-label">More</div>

      <button
        v-for="n in buyerNavFootItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="19" />
        <span>{{ n.label }}</span>
      </button>
    </nav>

    <!-- Refer & earn card -->
    <div class="refer-card" @click="navigate('/buyer/referrals')" style="cursor:pointer">
      <div class="rt1">Refer &amp; Earn</div>
      <div class="rt2">Invite friends and earn up to 5% on their orders.</div>
      <button class="go" @click.stop="navigate('/buyer/referrals')"><AppIcon name="chevR" :size="17" /></button>
    </div>

  </aside>
</template>
