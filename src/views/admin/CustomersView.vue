<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const search = ref('')
const raw = ref<any[]>([])
const tierTint: Record<string, string> = { Gold: 'gold', Silver: 'slate', Bronze: 'rose' }

const customers = computed(() =>
  raw.value.map((c) => ({
    name: `${c.user?.firstName ?? ''} ${c.user?.lastName ?? ''}`.trim() || c.user?.email || 'Customer',
    tier: c.tier || 'Bronze',
    orders: c.totalOrders || 0,
    last: c.user?.createdAt ? new Date(c.user.createdAt).toLocaleDateString() : '—',
    spent: Number(c.totalSpent || 0),
  })),
)
const list = computed(() => (search.value ? customers.value.filter((c) => c.name.toLowerCase().includes(search.value.toLowerCase())) : customers.value))
const totalSpent = computed(() => customers.value.reduce((s, c) => s + c.spent, 0))
const avgLtv = computed(() => (customers.value.length ? totalSpent.value / customers.value.length : 0))

onMounted(async () => {
  try { raw.value = (await adminService.customers()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
})
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">All registered users across Africa</p>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search customers…" /></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="users"  tint="blue"   label="Total customers" :value="String(customers.length)" delta="" :up="true" />
      <StatCard icon="dollar" tint="green"  label="Total spent"     :value="fmt(totalSpent, {decimals:0})" delta="" :up="true" />
      <StatCard icon="star"   tint="gold"   label="Avg. LTV"        :value="fmt(avgLtv, {decimals:0})" delta="" :up="true" />
      <StatCard icon="bag"    tint="violet" label="Orders"          :value="String(customers.reduce((s,c)=>s+c.orders,0))" delta="" :up="true" />
    </div>

    <div class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Customer</th><th>Tier</th><th>Orders</th><th>Last order</th><th class="right">Total spent</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in list" :key="i">
            <td>
              <div class="prod-cell">
                <div :style="{width:'38px',height:'38px',borderRadius:'50%',background:TINTS[tierTint[r.tier]][0],color:TINTS[tierTint[r.tier]][1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'14px',flex:'0 0 38px'}">
                  {{ r.name.split(' ').map((w:string)=>w[0]).join('') }}
                </div>
                <div>
                  <div class="cell-strong">{{ r.name }}</div>
                  <div class="cell-mut">Customer #{{ 1000 + i }}</div>
                </div>
              </div>
            </td>
            <td>
              <span class="badge no-dot" :style="{background:TINTS[tierTint[r.tier]][0],color:TINTS[tierTint[r.tier]][1]}">{{ r.tier }}</span>
            </td>
            <td>{{ r.orders }}</td>
            <td class="muted">{{ r.last }}</td>
            <td class="right cell-strong">{{ fmt(r.spent) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
