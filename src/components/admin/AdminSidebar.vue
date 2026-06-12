<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminNavItems, adminNavFootItems } from '@/data/admin'
import { hasPermission } from '@/composables/useAuth'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const route  = useRoute()
const router = useRouter()

const isActive = (path: string) => route.path === path

// Dashboard is always visible; every other item maps 1:1 to a permission scope.
function canSee(id: string) { return id === 'dashboard' || hasPermission(id) }
const navItems = computed(() => adminNavItems.filter((n) => canSee(n.id)))
const footItems = computed(() => adminNavFootItems.filter((n) => canSee(n.id)))

async function navigate(path: string) {
  await router.push(path)
}
</script>

<template>
  <aside :class="['sidebar', open ? 'open' : '']">
    <div class="brand" style="flex-direction:column;align-items:flex-start;gap:4px">
      <KintaLogo :size="34" />
      <div style="font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--accent);padding-left:44px">ADMIN</div>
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
      </button>

      <div v-if="footItems.length" class="nav-label">System</div>

      <button
        v-for="n in footItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="19" />
        <span>{{ n.label }}</span>
      </button>
    </nav>

    <!-- Admin profile card -->
    <div class="store-card">
      <div class="row">
        <img
          src="https://i.pravatar.cc/80?img=8"
          alt=""
          style="width:38px;height:38px;border-radius:50%;flex:0 0 38px"
        />
        <div style="min-width:0">
          <div class="store-name">Admin</div>
          <div class="store-plan" style="color:var(--muted-2)">Super Admin</div>
        </div>
        <AppIcon name="chevR" :size="16" style="color:var(--muted-2);margin-left:auto" />
      </div>
    </div>
  </aside>
</template>
