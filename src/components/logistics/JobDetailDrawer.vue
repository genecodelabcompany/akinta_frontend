<script setup lang="ts">
import { computed, inject } from 'vue'
import type { DeliveryJob } from '@/data/logistics'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'

const props = defineProps<{ job: DeliveryJob | null }>()
const emit  = defineEmits<{ close: [] }>()

const open = computed(() => !!props.job)
</script>

<template>
  <Teleport to="body">
    <div :class="['drawer-scrim', open ? 'open' : '']" @click="emit('close')" />
    <div :class="['drawer', open ? 'open' : '']">
      <template v-if="job">
        <div class="drawer-head">
          <div>
            <div class="muted" style="font-size:12.5px;font-weight:600">Delivery job</div>
            <h3 style="font-size:19px">{{ job.id }}</h3>
          </div>
          <button class="icon-btn" @click="emit('close')"><AppIcon name="x" /></button>
        </div>

        <div class="drawer-body">
          <!-- Job summary -->
          <div class="card card-pad" style="margin-bottom:14px">
            <div class="center" style="gap:13px">
              <AppTile :icon="job.icon" :tint="job.tint" :size="50" :radius="13" />
              <div style="flex:1">
                <div class="cell-strong" style="font-size:15px">{{ job.item }}</div>
                <div class="muted" style="font-size:13px">{{ job.from }} → {{ job.to }}</div>
                <div class="muted" style="font-size:12px;margin-top:2px">{{ job.buyer }}</div>
              </div>
            </div>
          </div>

          <!-- Status badges -->
          <div class="center" style="gap:8px;margin-bottom:16px;flex-wrap:wrap">
            <AppBadge :status="job.status" />
            <span class="badge no-dot" :style="job.priority === 'urgent' ? 'background:#fde9e9;color:#c0392b' : 'background:var(--surface-2);color:var(--muted)'">{{ job.priority.charAt(0).toUpperCase() + job.priority.slice(1) }}</span>
          </div>

          <!-- Details card -->
          <div class="card card-pad" style="margin-bottom:14px">
            <h3 style="font-size:15px;margin-bottom:14px">Delivery details</h3>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px;font-size:13px">
              <div>
                <div class="muted">Distance</div>
                <div class="cell-strong" style="margin-top:4px">{{ job.distance }}</div>
              </div>
              <div>
                <div class="muted">Estimated time</div>
                <div class="cell-strong" style="margin-top:4px">{{ job.eta }}</div>
              </div>
              <div>
                <div class="muted">Attempts</div>
                <div class="cell-strong" style="margin-top:4px">{{ job.attempts }}/3</div>
              </div>
              <div>
                <div class="muted">Order</div>
                <div class="cell-strong" style="margin-top:4px">#{{ job.order }}</div>
              </div>
            </div>
          </div>

          <!-- Earnings -->
          <div class="card card-pad" style="margin-bottom:14px;background:var(--green-soft)">
            <div style="display:flex;align-items:baseline;gap:8px">
              <AppIcon name="dollar" :size="19" style="color:var(--green-700)" />
              <div>
                <div class="muted" style="font-size:13px;color:var(--green-700)">Earnings</div>
                <div class="cell-strong" style="font-size:22px;color:var(--green-700);font-family:var(--font-head);margin-top:2px">GH₵ {{ job.amount }}</div>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="center" style="gap:10px">
            <button v-if="job.status === 'pending'" class="btn btn-primary" style="flex:1;justify-content:center">
              <AppIcon name="check" /> Accept job
            </button>
            <button v-else-if="job.status === 'active'" class="btn btn-primary" style="flex:1;justify-content:center">
              <AppIcon name="check" /> Mark delivered
            </button>
            <button v-else class="btn btn-ghost" disabled style="flex:1;justify-content:center">
              <AppIcon name="check" /> Completed
            </button>
            <button class="btn btn-ghost">
              <AppIcon name="phone" /> Call
            </button>
            <button class="btn btn-ghost">
              <AppIcon name="whatsapp" /> Chat
            </button>
          </div>
        </div>
      </template>
    </div>
  </Teleport>
</template>
