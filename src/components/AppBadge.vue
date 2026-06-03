<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: string
  text?: string
  noDot?: boolean
}>()

const badgeClass: Record<string, string> = {
  Delivered: 'b-delivered', Processing: 'b-processing', Shipped: 'b-shipped',
  Pending: 'b-pending', Cancelled: 'b-cancelled', active: 'b-active',
  low: 'b-low', draft: 'b-draft', escrow: 'b-escrow', released: 'b-released',
  disputed: 'b-cancelled', held: 'b-escrow', Paid: 'b-delivered',
  Held: 'b-escrow', Refunded: 'b-cancelled',
  // Admin statuses
  completed: 'b-delivered', processing: 'b-processing', pending: 'b-pending',
  suspended: 'b-cancelled', open: 'b-low', resolved: 'b-delivered',
  escalated: 'b-cancelled', flagged: 'b-cancelled',
}

const badgeText: Record<string, string> = {
  active: 'Active', low: 'Low stock', draft: 'Draft',
  escrow: 'In escrow', released: 'Released', disputed: 'Disputed', held: 'Held',
}

const cls = computed(() => `badge ${props.noDot ? 'no-dot' : ''} ${badgeClass[props.status] ?? 'b-draft'}`.trim())
const label = computed(() => props.text ?? badgeText[props.status] ?? props.status)
</script>

<template>
  <span :class="cls">{{ label }}</span>
</template>
