<script setup lang="ts">
import { computed, inject } from 'vue'
import type { Order } from '@/types'
import { CurrencyKey } from '@/composables/useCurrency'
import AppIcon from './AppIcon.vue'
import AppTile from './AppTile.vue'
import AppBadge from './AppBadge.vue'

const props = defineProps<{ order: Order | null }>()
const emit = defineEmits<{ close: [] }>()

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const steps = ['Order placed', 'Seller confirmed', 'Picked up', 'In transit', 'Delivered']
const stageBy: Record<string, number> = { Pending: 1, Processing: 2, Shipped: 4, Delivered: 5, Cancelled: 1 }
const stage = computed(() => props.order ? (stageBy[props.order.delivery] ?? 1) : 0)
const open = computed(() => !!props.order)
</script>

<template>
  <Teleport to="body">
    <div :class="['drawer-scrim', open ? 'open' : '']" @click="emit('close')" />
    <div :class="['drawer', open ? 'open' : '']">
      <template v-if="order">
        <div class="drawer-head">
          <div>
            <div class="muted" style="font-size:12.5px;font-weight:600">Order detail</div>
            <h3 style="font-size:19px">#{{ order.id }}</h3>
          </div>
          <button class="icon-btn" @click="emit('close')"><AppIcon name="x" /></button>
        </div>

        <div class="drawer-body">
          <div class="card card-pad" style="margin-bottom:14px">
            <div class="center" style="gap:13px">
              <AppTile :icon="order.icon" :tint="order.tint" :size="50" :radius="13" />
              <div style="flex:1">
                <div class="cell-strong" style="font-size:15px">{{ order.product }}</div>
                <div class="muted" style="font-size:13px">Qty 1 · {{ order.customer }}</div>
              </div>
              <div class="cell-strong" style="font-size:16px">{{ fmt(order.amount) }}</div>
            </div>
          </div>

          <div class="center" style="gap:8px;margin-bottom:16px;flex-wrap:wrap">
            <AppBadge :status="order.delivery" />
            <AppBadge :status="order.escrow" />
            <AppBadge :status="order.payment" />
          </div>

          <div class="card card-pad" style="margin-bottom:14px">
            <h3 style="font-size:15px;margin-bottom:16px">Delivery timeline</h3>
            <div v-for="(s, i) in steps" :key="s" style="display:flex;gap:13px;align-items:flex-start">
              <div style="display:flex;flex-direction:column;align-items:center">
                <div :style="{
                  width:'24px',height:'24px',borderRadius:'50%',
                  background: i < stage ? 'var(--accent)' : 'var(--surface-2)',
                  border: i < stage ? 'none' : '2px solid var(--border)',
                  display:'grid',placeItems:'center',color:'#fff',
                }">
                  <AppIcon v-if="i < stage" name="check" :size="13" />
                </div>
                <div v-if="i < steps.length - 1" :style="{
                  width:'2px',height:'26px',
                  background: i < stage ? 'var(--accent)' : 'var(--border)',
                }" />
              </div>
              <div style="padding-bottom:14px">
                <div :style="{
                  fontWeight: i === stage - 1 ? 700 : 600,
                  fontSize:'13.5px',
                  color: i < stage ? 'var(--ink)' : 'var(--muted)',
                }">{{ s }}</div>
                <div v-if="i < stage" class="muted" style="font-size:12px">
                  {{ order.date }} · {{ order.time }}
                </div>
              </div>
            </div>
          </div>

          <div class="center" style="gap:10px">
            <button class="btn btn-primary" style="flex:1;justify-content:center">
              <AppIcon name="check" /> Confirm order
            </button>
            <button class="btn btn-ghost">
              <AppIcon name="whatsapp" /> Message
            </button>
          </div>
        </div>
      </template>
    </div>
  </Teleport>
</template>
