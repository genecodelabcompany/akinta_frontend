<script setup lang="ts">
import { computed } from 'vue'
import { TINTS } from '@/data'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  icon: string
  tint: string
  size?: number
  radius?: number
}>()

const sz = computed(() => props.size ?? 42)
const r  = computed(() => props.radius ?? 11)
const [bg, fg] = TINTS[props.tint] ?? TINTS.slate
</script>

<template>
  <div
    :style="{
      width: `${sz}px`,
      height: `${sz}px`,
      flex: `0 0 ${sz}px`,
      borderRadius: `${r}px`,
      background: bg,
      color: fg,
      display: 'grid',
      placeItems: 'center',
    }"
  >
    <AppIcon :name="icon" :size="Math.round(sz * 0.46)" />
  </div>
</template>
