<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: string
  text?: string
  noDot?: boolean
}>()

const badgeClass: Record<string, string> = {
  Delivered: 'b-delivered', DELIVERED: 'b-delivered',
  Processing: 'b-processing', PROCESSING: 'b-processing',
  Shipped: 'b-shipped', SHIPPED: 'b-shipped',
  Pending: 'b-pending', PENDING: 'b-pending',
  Cancelled: 'b-cancelled', CANCELLED: 'b-cancelled',
  Paid: 'b-delivered', PAID: 'b-delivered',
  active: 'b-active',
  low: 'b-low', draft: 'b-draft', escrow: 'b-escrow', released: 'b-released',
  disputed: 'b-cancelled', held: 'b-escrow',
  Held: 'b-escrow', Refunded: 'b-cancelled',
  // Admin statuses
  completed: 'b-delivered', processing: 'b-processing', pending: 'b-pending',
  suspended: 'b-cancelled', open: 'b-low', resolved: 'b-delivered',
  escalated: 'b-cancelled', flagged: 'b-cancelled',
  // Sourcing requests
  matched: 'b-active', closed: 'b-draft',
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
