<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  data: number[]
  color: string
  w?: number
  h?: number
  fill?: boolean
}>()

const W = computed(() => props.w ?? 150)
const H = computed(() => props.h ?? 38)

const paths = computed(() => {
  const d = props.data
  const min = Math.min(...d), max = Math.max(...d), rng = max - min || 1
  const step = W.value / (d.length - 1)
  const pts = d.map((v, i) => [i * step, H.value - 4 - ((v - min) / rng) * (H.value - 8)] as [number, number])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${W.value} ${H.value} L0 ${H.value} Z`
  return { line, area }
})

const gradId = computed(() => `sp${props.color.replace('#', '')}`)
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" width="100%" :height="H" preserveAspectRatio="none">
    <defs v-if="fill">
      <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="color" stop-opacity="0.18" />
        <stop offset="1" :stop-color="color" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path v-if="fill" :d="paths.area" :fill="`url(#${gradId})`" />
    <path :d="paths.line" fill="none" :stroke="color" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>
