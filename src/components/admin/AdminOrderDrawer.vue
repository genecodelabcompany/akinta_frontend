<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import type { Order } from '@/types'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminSellers } from '@/data/admin'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'

const props = defineProps<{ order: Order | null }>()
const emit  = defineEmits<{ close: [] }>()
const router = useRouter()

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)
const open     = computed(() => !!props.order)

const steps = ['Order placed','Seller confirmed','Picked up','In transit','Delivered']
const stageBy: Record<string, string> = { Pending:'1', Processing:'2', Shipped:'4', Delivered:'5', Cancelled:'1' }
const stage    = computed(() => props.order ? Number(stageBy[props.order.delivery] ?? 1) : 0)

function goEscrow() {
  emit('close')
  router.push('/admin/escrow')
}

function goAudit() {
  emit('close')
  router.push('/admin/audit')
}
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
          <!-- Product summary -->
          <div class="card card-pad" style="margin-bottom:14px">
            <div class="center" style="gap:13px">
              <AppTile :icon="order.icon" :tint="order.tint" :size="50" :radius="13" />
              <div style="flex:1">
                <div class="cell-strong" style="font-size:15px">{{ order.product }}</div>
                <div class="muted" style="font-size:13px">
                  Qty 1 · {{ order.customer }}
                </div>
                <div class="muted" style="font-size:12px;margin-top:2px">
                  Seller: {{ adminSellers[0].name }}
                </div>
              </div>
              <div class="cell-strong" style="font-size:16px">{{ fmt(order.amount) }}</div>
            </div>
          </div>

          <!-- Status badges -->
          <div class="center" style="gap:8px;margin-bottom:16px;flex-wrap:wrap">
            <AppBadge :status="order.delivery" />
            <AppBadge :status="order.escrow" />
            <AppBadge :status="order.payment" />
          </div>

          <!-- Timeline -->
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
                <div v-if="i < steps.length - 1" :style="{width:'2px',height:'26px',background: i < stage ? 'var(--accent)' : 'var(--border)'}" />
              </div>
              <div style="padding-bottom:14px">
                <div :style="{fontWeight: i === stage-1 ? 700 : 600,fontSize:'13.5px',color: i < stage ? 'var(--ink)' : 'var(--muted)'}">{{ s }}</div>
                <div v-if="i < stage" class="muted" style="font-size:12px">{{ order.date }} · {{ order.time }}</div>
              </div>
            </div>
          </div>

          <!-- Admin actions -->
          <div class="center" style="gap:10px">
            <button class="btn btn-primary" style="flex:1;justify-content:center" @click="goEscrow">
              <AppIcon name="shield" /> Manage escrow
            </button>
            <button class="btn btn-ghost" @click="goAudit">
              <AppIcon name="receipt" /> Audit log
            </button>
          </div>


          <!-- Escrow note -->
          <div style="margin-top:14px;padding:12px 14px;background:var(--violet-soft);border-radius:var(--r-sm);font-size:13px;color:#6d28d9">
            <strong>Admin action</strong> — any escrow change is logged to the platform audit trail and notified to both buyer and seller.
          </div>
        </div>
      </template>
    </div>
  </Teleport>
</template>
