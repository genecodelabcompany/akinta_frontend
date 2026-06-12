<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps<{ roleLabel?: string }>()

const router = useRouter()
const { session, logout: authLogout } = useAuth()

const open = ref(false)
const name = computed(() => session.value?.name || 'User')
const email = computed(() => session.value?.email || '')
const avatar = computed(() => session.value?.avatar || `https://i.pravatar.cc/80?u=${encodeURIComponent(email.value || name.value)}`)
const ROLE_LABELS: Record<string, string> = { buyer: 'Customer', seller: 'Seller', rider: 'Rider', admin: 'Admin' }
const role = computed(() => props.roleLabel || ROLE_LABELS[session.value?.role ?? ''] || 'User')

async function logout() {
  open.value = false
  await authLogout()
  router.push('/login')
}
</script>

<template>
  <div class="pm-wrap">
    <div class="profile-chip" title="Account" @click="open = !open">
      <img class="av" :src="avatar" :alt="name" />
      <div>
        <div class="nm">{{ name }}</div>
        <div class="rl">{{ role }}</div>
      </div>
      <AppIcon name="chevDown" :size="16" style="color:var(--muted)" />
    </div>

    <div v-if="open" class="pm-scrim" @click="open = false" />
    <div v-if="open" class="pm-menu">
      <div class="pm-head">
        <img class="pm-av" :src="avatar" :alt="name" />
        <div style="min-width:0">
          <div class="pm-name">{{ name }}</div>
          <div class="pm-email">{{ email }}</div>
        </div>
      </div>
      <div class="pm-divider" />
      <button class="pm-item pm-logout" @click="logout">
        <AppIcon name="external" :size="16" /> Log out
      </button>
    </div>
  </div>
</template>

<style scoped>
.pm-wrap { position: relative; }
.pm-scrim { position: fixed; inset: 0; z-index: 90; }
.pm-menu {
  position: absolute; right: 0; top: 52px; width: 248px; z-index: 100;
  background: #fff; border: 1px solid var(--border); border-radius: 14px;
  box-shadow: 0 16px 44px rgba(0,0,0,.18); overflow: hidden; padding: 6px;
}
.pm-head { display: flex; align-items: center; gap: 10px; padding: 12px; }
.pm-av { width: 40px; height: 40px; border-radius: 50%; flex: 0 0 40px; }
.pm-name { font-size: 14px; font-weight: 700; color: var(--ink); }
.pm-email { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pm-divider { height: 1px; background: var(--border-3); margin: 4px 6px; }
.pm-item { width: 100%; display: flex; align-items: center; gap: 10px; padding: 11px 12px; border: none; background: none; border-radius: 9px; font-size: 13.5px; font-weight: 600; cursor: pointer; text-align: left; }
.pm-item:hover { background: var(--surface-2); }
.pm-logout { color: var(--danger, #dc2626); }
</style>
