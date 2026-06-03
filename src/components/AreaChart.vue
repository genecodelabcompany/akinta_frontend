<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'

const props = defineProps<{
  data: number[]
  labels: string[]
}>()

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const W = 720, H = 250, padL = 8, padB = 28, padT = 28
const hoveredIndex = ref(3)

const pts = computed(() => {
  const max = Math.max(...props.data) * 1.18
  const min = 0, rng = max - min || 1
  const iw = W - padL, ih = H - padB - padT
  const step = iw / (props.data.length - 1)
  return props.data.map((d, i) => [padL + i * step, padT + ih - ((d - min) / rng) * ih] as [number, number])
})

const path = computed(() =>
  pts.value.reduce((acc, p, i, a) => {
    if (i === 0) return `M${p[0]},${p[1]}`
    const prev = a[i - 1]
    const cx = (prev[0] + p[0]) / 2
    return acc + ` C${cx},${prev[1]} ${cx},${p[1]} ${p[0]},${p[1]}`
  }, '')
)

const area = computed(() => {
  const last = pts.value[pts.value.length - 1]
  const first = pts.value[0]
  return `${path.value} L${last[0]},${padT + H - padB - padT} L${first[0]},${padT + H - padB - padT} Z`
})

const step = computed(() => (W - padL) / (props.data.length - 1))
const gridY = [0, 0.25, 0.5, 0.75, 1].map(f => padT + (H - padB - padT) - f * (H - padB - padT))
const gridVals = computed(() => {
  const max = Math.max(...props.data) * 1.18
  return [0, 0.25, 0.5, 0.75, 1].map(f => max * f)
})
</script>

<template>
  <div style="position:relative">
    <svg :viewBox="`0 0 ${W} ${H}`" width="100%" style="display:block">
      <defs>
        <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--accent)" stop-opacity="0.22" />
          <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
        </linearGradient>
      </defs>
      <line v-for="(y, i) in gridY" :key="i" :x1="padL" :y1="y" :x2="W" :y2="y" stroke="var(--border-2)" stroke-width="1" />
      <text v-for="(v, i) in gridVals" :key="i" :x="padL" :y="gridY[i] - 5" font-size="10.5" fill="var(--muted-2)" font-weight="600">
        {{ v >= 1000 ? `${(v/1000).toFixed(0)}K` : v.toFixed(0) }}
      </text>
      <path :d="area" fill="url(#areaG)" />
      <path :d="path" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
      <g v-for="(p, i) in pts" :key="i" @mouseenter="hoveredIndex = i" style="cursor:pointer">
        <rect :x="p[0] - step / 2" :y="padT" :width="step" :height="H - padB - padT" fill="transparent" />
        <line v-if="hoveredIndex === i" :x1="p[0]" :y1="padT" :x2="p[0]" :y2="padT + H - padB - padT"
              stroke="var(--accent)" stroke-width="1" stroke-dasharray="3 3" opacity="0.5" />
        <circle :cx="p[0]" :cy="p[1]" :r="hoveredIndex === i ? 5.5 : 3.5"
                fill="#fff" stroke="var(--accent)" stroke-width="2.5" />
      </g>
      <text v-for="(l, i) in labels" :key="i" :x="pts[i][0]" :y="H - 8" font-size="11" fill="var(--muted)" text-anchor="middle" font-weight="500">{{ l }}</text>
    </svg>
    <div v-if="hoveredIndex != null && pts[hoveredIndex]"
         :style="{
           position:'absolute', top:'4px',
           left:`${(pts[hoveredIndex][0] / W) * 100}%`,
           transform:'translateX(-50%)',
           background:'var(--surface)', border:'1px solid var(--border)',
           borderRadius:'10px', padding:'8px 12px', boxShadow:'var(--shadow)',
           pointerEvents:'none', whiteSpace:'nowrap',
         }">
      <div style="font-size:11px;color:var(--muted);font-weight:600">{{ labels[hoveredIndex] }}, 2024</div>
      <div style="font-size:15px;font-weight:800;color:var(--ink);font-family:var(--font-head)">{{ fmt(data[hoveredIndex]) }}</div>
    </div>
  </div>
</template>
