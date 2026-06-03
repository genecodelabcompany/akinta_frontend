<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminDisputes } from '@/data/admin'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const disputes = ref(adminDisputes.map(d => ({ ...d })))

function resolve(id: string) {
  const d = disputes.value.find(d => d.id === id)
  if (d) d.status = 'resolved'
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">
        {{ disputes.filter(d => d.status === 'open').length }} open cases requiring resolution
      </p>
      <button class="btn btn-ghost"><AppIcon name="download" :size="16" /> Export</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="help"  tint="rose"   label="Open cases"      :value="String(disputes.filter(d=>d.status==='open').length)" delta="5.6%" :up="false" />
      <StatCard icon="clock" tint="gold"   label="Avg. resolution" value="2.4 days"   delta="0.3d faster" :up="true" />
      <StatCard icon="check" tint="green"  label="Resolved (30d)"  value="218"        delta="12%"          :up="true" />
      <StatCard icon="dollar"tint="violet" label="Funds in dispute":value="fmt(6240,{decimals:0})" foot="held" delta="—" :up="true" />
    </div>

    <div class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Case</th><th>Order</th><th>Buyer</th><th>Seller</th><th>Reason</th><th>Age</th><th>Status</th><th class="right">Amount</th><th class="right">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="d in disputes" :key="d.id">
            <td class="cell-strong">{{ d.id }}</td>
            <td class="muted">#{{ d.order }}</td>
            <td>{{ d.buyer }}</td>
            <td class="muted">{{ d.seller }}</td>
            <td>{{ d.reason }}</td>
            <td class="muted">{{ d.age }}</td>
            <td><AppBadge :status="d.status" /></td>
            <td class="right cell-strong">{{ fmt(d.amount) }}</td>
            <td class="right">
              <div v-if="d.status !== 'resolved'" class="center" style="gap:6px;justify-content:flex-end">
                <button class="btn btn-primary btn-sm" @click="resolve(d.id)">
                  <AppIcon name="check" :size="13" /> Resolve
                </button>
                <button class="btn btn-ghost btn-sm" style="color:var(--danger)">Escalate</button>
              </div>
              <span v-else class="muted" style="font-size:12.5px">Closed</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
