<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const subs = ref<any[]>([])
const plans = ref<any[]>([])
const loading = ref(false)

const mapped = computed(() =>
  subs.value.map((s) => ({
    store: s.store?.name || '—',
    plan: s.plan?.displayName || s.plan?.name || '—',
    price: Number(s.plan?.price || 0),
    status: String(s.status || '').toLowerCase(),
    periodEnd: s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString() : '—',
  })),
)
const activeCount = computed(() => mapped.value.filter((s) => s.status === 'active').length)
const mrr = computed(() => mapped.value.filter((s) => s.status === 'active').reduce((s, x) => s + x.price, 0))

async function load() {
  loading.value = true
  try {
    const res = await adminService.subscriptions()
    subs.value = res?.subscriptions || []
    plans.value = res?.plans || []
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Plans and store subscriptions</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <StatCard icon="crown" tint="gold" label="Active subscriptions" :value="String(activeCount)" delta="" :up="true" />
      <StatCard icon="layers" tint="blue" label="Plans" :value="String(plans.length)" delta="" :up="true" />
      <StatCard icon="dollar" tint="green" label="MRR" :value="fmt(mrr, { decimals: 0 })" delta="" :up="true" />
    </div>

    <!-- Plans -->
    <div class="grid" :style="`grid-template-columns:repeat(${Math.max(1, plans.length)},1fr);margin-bottom:var(--gap)`">
      <div v-for="p in plans" :key="p.id" class="card card-pad">
        <div class="cell-strong" style="font-size:15px">{{ p.displayName || p.name }}</div>
        <div style="font-family:var(--font-head);font-size:24px;font-weight:800;margin-top:6px">{{ Number(p.price) === 0 ? 'Free' : fmt(Number(p.price)) }}<span class="muted" style="font-size:12px;font-weight:400"> /mo</span></div>
        <div class="muted" style="font-size:12.5px;margin-top:4px">{{ (p.features || []).length }} features</div>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head"><h3>Store subscriptions</h3></div>
      <div v-if="loading" style="padding:32px;text-align:center;color:var(--muted)">Loading…</div>
      <div v-else-if="!mapped.length" style="padding:40px 24px;text-align:center;color:var(--muted)">No store subscriptions yet — stores are on the Free tier by default.</div>
      <table v-else class="tbl">
        <thead><tr><th>Store</th><th>Plan</th><th class="right">Price</th><th>Status</th><th class="right">Renews</th></tr></thead>
        <tbody>
          <tr v-for="(s, i) in mapped" :key="i">
            <td class="cell-strong">{{ s.store }}</td>
            <td>{{ s.plan }}</td>
            <td class="right">{{ fmt(s.price) }}</td>
            <td><AppBadge :status="s.status" /></td>
            <td class="right muted">{{ s.periodEnd }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
