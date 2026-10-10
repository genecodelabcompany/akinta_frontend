<script setup lang="ts">
import { useToast } from '@/composables/useToast'

const { toasts, dismiss } = useToast()

const tints: Record<string, { bg: string; border: string; fg: string; icon: string }> = {
  success: { bg: '#f0fdf4', border: '#bbf7d0', fg: '#16a34a', icon: '✓' },
  error:   { bg: '#fef2f2', border: '#fecaca', fg: '#dc2626', icon: '!' },
  info:    { bg: '#eff6ff', border: '#bfdbfe', fg: '#2563eb', icon: 'i' },
  warning: { bg: '#fffbeb', border: '#fde68a', fg: '#d97706', icon: '!' },
}
</script>

<template>
  <div class="toast-host">
    <transition-group name="toast">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="toast"
        :style="{ background: tints[t.type].bg, borderColor: tints[t.type].border }"
        @click="dismiss(t.id)"
      >
        <span class="toast-badge" :style="{ background: tints[t.type].fg }">{{ tints[t.type].icon }}</span>
        <span class="toast-msg">{{ t.message }}</span>
      </div>
    </transition-group>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  top: 18px;
  right: 18px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 380px;
}
.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  cursor: pointer;
  font-size: 14px;
  color: #1f2937;
}
.toast-badge {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}
.toast-msg { line-height: 1.35; }
.toast-enter-active, .toast-leave-active { transition: all 0.25s ease; }
.toast-enter-from { opacity: 0; transform: translateX(20px); }
.toast-leave-to { opacity: 0; transform: translateX(20px); }
</style>
