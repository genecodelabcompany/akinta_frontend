<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data'
import { ordersService } from '@/services/orders'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const search = ref('')
const ordersRaw = ref<any[]>([])
const loading = ref(false)

const PAID = ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'COMPLETED']

// Derive a customer list from the seller's orders.
const customers = computed(() => {
  const map = new Map<string, { name: string; orders: number; spent: number; last: string; lastTs: number }>()
  for (const o of ordersRaw.value) {
    const id = o.buyerId
    const name = o.buyer ? `${o.buyer.firstName ?? ''} ${o.buyer.lastName ?? ''}`.trim() || 'Customer' : 'Customer'
    const ts = new Date(o.createdAt).getTime()
    const cur = map.get(id) || { name, orders: 0, spent: 0, last: '', lastTs: 0 }
    cur.orders += 1
    if (PAID.includes(o.status)) cur.spent += Number(o.totalAmount)
    if (ts > cur.lastTs) { cur.lastTs = ts; cur.last = new Date(o.createdAt).toLocaleDateString() }
    map.set(id, cur)
  }
  let arr = Array.from(map.values()).map((c) => ({
    ...c,
    tier: c.spent > 2000 ? 'Gold' : c.spent > 500 ? 'Silver' : 'Bronze',
  }))
  if (search.value) arr = arr.filter((c) => c.name.toLowerCase().includes(search.value.toLowerCase()))
  return arr.sort((a, b) => b.spent - a.spent)
})

const totalCustomers = computed(() => new Set(ordersRaw.value.map((o) => o.buyerId)).size)
const repeatRate = computed(() => {
  const counts = new Map<string, number>()
  ordersRaw.value.forEach((o) => counts.set(o.buyerId, (counts.get(o.buyerId) || 0) + 1))
  const repeat = Array.from(counts.values()).filter((n) => n > 1).length
  return totalCustomers.value ? Math.round((repeat / totalCustomers.value) * 100) : 0
})
const aov = computed(() => {
  const paid = ordersRaw.value.filter((o) => PAID.includes(o.status))
  if (!paid.length) return 0
  return paid.reduce((s, o) => s + Number(o.totalAmount), 0) / paid.length
})

const tierTint: Record<string, string> = { Gold: 'gold', Silver: 'slate', Bronze: 'rose' }

async function load() {
  loading.value = true
  try {
    ordersRaw.value = (await ordersService.merchantOrders()) || []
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
    <PageHead title="Customers" :sub="`${totalCustomers} customers`">
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search customers…" /></div>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="users" tint="blue" label="Total customers" :value="String(totalCustomers)" delta="" :up="true" />
      <StatCard icon="star" tint="gold" label="Repeat rate" :value="`${repeatRate}%`" delta="" :up="true" />
      <StatCard icon="dollar" tint="green" label="Avg. order value" :value="fmt(aov)" delta="" :up="true" />
      <StatCard icon="bag" tint="violet" label="Orders" :value="String(ordersRaw.length)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!customers.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppIcon name="users" :size="40" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No customers yet</h3>
      <p class="cell-mut" style="margin:0">Customers appear here once they order from your store.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Customer</th><th>Tier</th><th>Orders</th><th>Last order</th><th class="right">Total spent</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in customers" :key="i">
            <td>
              <div class="prod-cell">
                <div :style="{ width: '38px', height: '38px', borderRadius: '50%', background: TINTS[tierTint[r.tier]][0], color: TINTS[tierTint[r.tier]][1], display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '14px' }">
                  {{ r.name.split(' ').map((w) => w[0]).join('').slice(0, 2) }}
                </div>
                <div><div class="cell-strong">{{ r.name }}</div></div>
              </div>
            </td>
            <td><span class="badge no-dot" :style="{ background: TINTS[tierTint[r.tier]][0], color: TINTS[tierTint[r.tier]][1] }">{{ r.tier }}</span></td>
            <td>{{ r.orders }}</td>
            <td class="muted">{{ r.last }}</td>
            <td class="right cell-strong">{{ fmt(r.spent) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
