<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { navItems, navFootItems } from '@/data'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const route = useRoute()
const router = useRouter()

function isActive(path: string) {
  return route.path === path
}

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
        v-for="n in navItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="19" />
        <span>{{ n.label }}</span>
        <span v-if="n.badge" class="nav-badge">{{ n.badge }}</span>
        <span v-if="n.tag" class="nav-tag">{{ n.tag }}</span>
      </button>

      <div class="nav-label">Account</div>

      <button
        v-for="n in navFootItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="19" />
        <span>{{ n.label }}</span>
      </button>
    </nav>

    <div class="store-card">
      <div class="row">
        <div class="store-avatar">BW</div>
        <div style="min-width:0">
          <div class="store-name">Boss Wear GH</div>
          <div class="store-plan">
            <AppIcon name="crown" :size="13" /> Premium Plan
          </div>
        </div>
      </div>
      <button class="btn-store" @click="router.push('/seller/dashboard')">View storefront</button>
    </div>
  </aside>
</template>
