<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  data: { name: string; pct: number; count: number; color: string }[]
  total: string
  label: string
}>()

const R = 70, sw = 22
const C = computed(() => 2 * Math.PI * R)

const segments = computed(() => {
  let acc = 0
  return props.data.map(d => {
    const len = (d.pct / 100) * C.value
    const offset = -acc
    acc += len
    return { ...d, len, offset }
  })
})
</script>

<template>
  <div style="position:relative;width:180px;height:180px">
    <svg viewBox="0 0 180 180" width="180" height="180" style="transform:rotate(-90deg)">
      <circle cx="90" cy="90" :r="R" fill="none" stroke="var(--surface-2)" :stroke-width="sw" />
      <circle
        v-for="(s, i) in segments" :key="i"
        cx="90" cy="90" :r="R" fill="none"
        :stroke="s.color" :stroke-width="sw"
        :stroke-dasharray="`${s.len} ${C - s.len}`"
        :stroke-dashoffset="s.offset"
        stroke-linecap="round"
      />
    </svg>
    <div style="position:absolute;inset:0;display:grid;placeItems:center;text-align:center">
      <div>
        <div style="font-size:28px;font-weight:800;font-family:var(--font-head);color:var(--ink)">{{ total }}</div>
        <div style="font-size:12px;color:var(--muted);font-weight:600">{{ label }}</div>
      </div>
    </div>
  </div>
</template>
