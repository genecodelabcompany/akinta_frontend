<script setup lang="ts">
import AppTile from './AppTile.vue'
import AppIcon from './AppIcon.vue'
import SparkLine from './SparkLine.vue'

defineProps<{
  icon: string
  tint: string
  label: string
  value: string
  delta?: string
  up?: boolean
  spark?: number[]
  sparkColor?: string
  foot?: string
}>()
</script>

<template>
  <div class="stat">
    <div class="stat-top">
      <AppTile :icon="icon" :tint="tint" :size="40" :radius="12" />
      <span class="stat-label">{{ label }}</span>
    </div>
    <div class="stat-val">{{ value }}</div>
    <div v-if="spark" style="margin-top:2px">
      <SparkLine :data="spark" :color="sparkColor ?? '#16A34A'" fill />
    </div>
    <div v-if="delta != null" class="stat-foot">
      <span :class="up ? 'trend-up' : 'trend-down'">
        <AppIcon :name="up ? 'arrowUp' : 'arrowDown'" :size="14" />
      </span>
      <span :class="up ? 'trend-up' : 'trend-down'">{{ delta }}</span>
      <span class="muted">{{ foot ?? 'vs last 7 days' }}</span>
    </div>
  </div>
</template>
