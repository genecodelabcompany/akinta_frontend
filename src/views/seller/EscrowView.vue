<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { escrowService } from '@/services/escrow'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import DatePill from '@/components/DatePill.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const raw = ref<any[]>([])
const loading = ref(false)
const search = ref('')

function heldFor(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days <= 0) return 'today'
  return `${days} day${days > 1 ? 's' : ''}`
}

const held = computed(() => raw.value.filter((e) => e.status === 'HELD'))
const disputed = computed(() => raw.value.filter((e) => e.status === 'DISPUTED'))
const heldTotal = computed(() => held.value.reduce((s, e) => s + Number(e.totalAmount), 0))
const netTotal = computed(() => held.value.reduce((s, e) => s + Number(e.sellerNetAmount), 0))
const disputedTotal = computed(() => disputed.value.reduce((s, e) => s + Number(e.totalAmount), 0))

const list = computed(() => {
  if (!search.value) return raw.value
  const q = search.value.toLowerCase()
  return raw.value.filter((e) => (e.orderId || '').toLowerCase().includes(q))
})

async function load() {
  loading.value = true
  try {
    raw.value = (await escrowService.myEscrow()) || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <PageHead title="Escrow" sub="Buyer-protected funds held until delivery is confirmed">
      <DatePill />
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="shield" tint="violet" label="Escrow held" :value="fmt(heldTotal)" :foot="`${held.length} orders protected`" delta="—" :up="true" />
      <StatCard icon="wallet" tint="green" label="Net to receive" :value="fmt(netTotal)" foot="after fees & commission" delta="—" :up="true" />
      <StatCard icon="clock" tint="gold" label="Active holds" :value="String(held.length)" foot="awaiting delivery" delta="—" :up="true" />
      <StatCard icon="x" tint="rose" label="Disputed" :value="fmt(disputedTotal)" :foot="`${disputed.length} open case(s)`" delta="—" :up="false" />
    </div>

    <div class="esc-info-banner">
      <AppIcon name="shield" :size="18" style="color:#1d4ed8;flex:0 0 18px" />
      <div>
        <strong>How KINTA Escrow works:</strong>
        When a buyer pays, funds are held securely. Upon delivery confirmation (or auto-release after the hold window), your net amount is released to your wallet automatically.
      </div>
    </div>

    <div class="card">
      <div class="esc-table-head">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Funds in Escrow</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">{{ held.length }} orders actively held</p>
        </div>
        <div class="search" style="min-width:200px">
          <AppIcon name="search" :size="16" />
          <input v-model="search" placeholder="Search by order…" />
        </div>
      </div>

      <div v-if="loading" style="padding:40px;text-align:center;color:var(--muted)">Loading escrow…</div>
      <div v-else-if="!list.length" style="padding:48px 24px;text-align:center">
        <AppTile icon="shield" tint="slate" :size="44" style="margin:0 auto 14px" />
        <p class="cell-mut" style="margin:0">No funds currently in escrow.</p>
      </div>

      <table v-else class="tbl">
        <thead>
          <tr><th>Order</th><th>Held for</th><th>Status</th><th class="right">Gross</th><th class="right">Your net</th></tr>
        </thead>
        <tbody>
          <tr v-for="e in list" :key="e.id">
            <td><span class="esc-order-link">#{{ (e.orderId || '').slice(-8) }}</span></td>
            <td><div class="esc-held-pill"><AppIcon name="clock" :size="13" /> {{ heldFor(e.heldAt) }}</div></td>
            <td><AppBadge :status="e.status === 'HELD' ? 'held' : 'disputed'" /></td>
            <td class="right">{{ fmt(Number(e.totalAmount)) }}</td>
            <td class="right"><span style="font-family:var(--font-head);font-size:14px;font-weight:800;color:var(--ink)">{{ fmt(Number(e.sellerNetAmount)) }}</span></td>
          </tr>
        </tbody>
      </table>

      <div class="esc-table-foot">
        <span class="cell-mut">Total held: <strong style="color:var(--ink)">{{ fmt(heldTotal) }}</strong></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.esc-info-banner { display: flex; align-items: flex-start; gap: 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: var(--r); padding: 14px 18px; margin-bottom: var(--gap); font-size: 13.5px; color: #1e3a5f; line-height: 1.5; }
.esc-table-head { display: flex; align-items: flex-start; justify-content: space-between; padding: var(--pad) var(--pad) 16px; gap: 16px; flex-wrap: wrap; }
.esc-order-link { color: var(--accent); font-weight: 700; font-size: 13.5px; font-family: ui-monospace, 'SF Mono', monospace; }
.esc-held-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: var(--muted); background: var(--surface-3); padding: 3px 9px; border-radius: 20px; font-weight: 600; }
.esc-table-foot { display: flex; align-items: center; justify-content: space-between; padding: 14px var(--pad); border-top: 1px solid var(--border-3); }
</style>
