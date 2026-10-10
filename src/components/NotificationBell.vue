<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { notificationsService } from '@/services/notifications'
import AppIcon from '@/components/AppIcon.vue'

const open = ref(false)
const items = ref<any[]>([])
const unread = ref(0)
const loading = ref(false)
let timer: any = null

async function refreshCount() {
  try { unread.value = await notificationsService.unreadCount() } catch { /* ignore */ }
}

async function loadList() {
  loading.value = true
  try { items.value = (await notificationsService.list()) || [] } catch { /* ignore */ } finally { loading.value = false }
}

async function toggle() {
  open.value = !open.value
  if (open.value) await loadList()
}

async function markAll() {
  try {
    await notificationsService.markAllRead()
    items.value = items.value.map((n) => ({ ...n, isRead: true }))
    unread.value = 0
  } catch { /* ignore */ }
}

async function onItem(n: any) {
  if (!n.isRead) {
    try { await notificationsService.markRead(n.id); n.isRead = true; unread.value = Math.max(0, unread.value - 1) } catch { /* ignore */ }
  }
}

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

onMounted(() => {
  refreshCount()
  timer = setInterval(refreshCount, 60000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="nb-wrap">
    <button class="nb-btn" @click="toggle" aria-label="Notifications">
      <AppIcon name="bell" :size="19" />
      <span v-if="unread > 0" class="nb-badge">{{ unread > 9 ? '9+' : unread }}</span>
    </button>

    <div v-if="open" class="nb-scrim" @click="open = false" />
    <div v-if="open" class="nb-panel">
      <div class="nb-head">
        <strong>Notifications</strong>
        <button v-if="items.length" class="nb-mark" @click="markAll">Mark all read</button>
      </div>
      <div class="nb-body">
        <div v-if="loading" class="nb-empty">Loading…</div>
        <div v-else-if="!items.length" class="nb-empty">No notifications yet</div>
        <button v-for="n in items" :key="n.id" :class="['nb-item', n.isRead ? '' : 'unread']" @click="onItem(n)">
          <span class="nb-dot" :style="{ opacity: n.isRead ? 0 : 1 }" />
          <span class="nb-content">
            <span class="nb-title">{{ n.title }}</span>
            <span class="nb-text">{{ n.body }}</span>
          </span>
          <span class="nb-time">{{ timeAgo(n.createdAt) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nb-wrap { position: relative; }
.nb-btn { position: relative; width: 38px; height: 38px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); display: grid; place-items: center; cursor: pointer; color: var(--ink-2); }
.nb-btn:hover { background: var(--surface-2); }
.nb-badge { position: absolute; top: -4px; right: -4px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9px; background: var(--danger, #ef4444); color: #fff; font-size: 10px; font-weight: 800; display: grid; place-items: center; }
.nb-scrim { position: fixed; inset: 0; z-index: 90; }
.nb-panel { position: absolute; right: 0; top: 46px; width: 340px; max-height: 440px; background: #fff; border: 1px solid var(--border); border-radius: 14px; box-shadow: 0 16px 44px rgba(0,0,0,.18); z-index: 100; overflow: hidden; display: flex; flex-direction: column; }
.nb-head { display: flex; align-items: center; justify-content: space-between; padding: 13px 15px; border-bottom: 1px solid var(--border-3); font-size: 14px; }
.nb-mark { border: none; background: none; color: var(--accent); font-size: 12.5px; font-weight: 600; cursor: pointer; }
.nb-body { overflow-y: auto; }
.nb-empty { padding: 32px; text-align: center; color: var(--muted); font-size: 13px; }
.nb-item { width: 100%; display: flex; gap: 9px; align-items: flex-start; padding: 12px 15px; border: none; border-bottom: 1px solid var(--border-3); background: none; text-align: left; cursor: pointer; }
.nb-item:hover { background: var(--surface-2); }
.nb-item.unread { background: #f0fdf4; }
.nb-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex: 0 0 7px; margin-top: 5px; }
.nb-content { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.nb-title { font-size: 13.5px; font-weight: 700; color: var(--ink); }
.nb-text { font-size: 12.5px; color: var(--muted); line-height: 1.4; }
.nb-time { font-size: 11px; color: var(--muted-2, #94a3b8); flex: 0 0 auto; }
</style>
