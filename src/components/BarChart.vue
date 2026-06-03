<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  data: number[]
  labels: string[]
  color?: string
}>()

const max = computed(() => Math.max(...props.data) * 1.1)
</script>

<template>
  <div style="display:flex;align-items:flex-end;gap:10px;height:200px;padding:0 4px">
    <div
      v-for="(d, i) in data"
      :key="i"
      style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;height:100%;justify-content:flex-end"
    >
      <div
        :style="{
          width: '70%',
          maxWidth: '38px',
          height: `${(d / max) * 100}%`,
          background: i === data.length - 1 ? 'var(--accent)' : (color ?? 'var(--accent-soft)'),
          borderRadius: '8px 8px 4px 4px',
          transition: 'height .5s',
          minHeight: '4px',
        }"
      />
      <span style="font-size:11px;color:var(--muted);font-weight:600">{{ labels[i] }}</span>
    </div>
  </div>
</template>
