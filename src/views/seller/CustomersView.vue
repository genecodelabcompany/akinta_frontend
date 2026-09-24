<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { ordersService } from '@/services/orders'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const loading = ref(true)
const customers = ref<Array<{ name: string; orders: number; spent: number; last: string; tier: string }>>([])
const totalCount = ref(0)

onMounted(async () => {
  try {
    const res = await ordersService.sellerList({ limit: 500 })
    const orders: any[] = Array.isArray(res?.data) ? res.data : []

    // Group by buyer
    const byBuyer: Record<string, { name: string; count: number; spent: number; lastDate: string }> = {}
    orders.forEach((o: any) => {
      const id = o.buyerId ?? 'unknown'
      const name = o.buyer?.firstName ? `${o.buyer.firstName} ${o.buyer.lastName}`.trim() : 'Customer'
      if (!byBuyer[id]) byBuyer[id] = { name, count: 0, spent: 0, lastDate: '' }
      byBuyer[id].count++
      byBuyer[id].spent += Number(o.totalAmount ?? 0)
      if (o.createdAt && o.createdAt > byBuyer[id].lastDate) byBuyer[id].lastDate = o.createdAt
    })

    const list = Object.values(byBuyer).sort((a, b) => b.spent - a.spent)
    totalCount.value = list.length
    customers.value = list.map(c => ({
      name: c.name,
      orders: c.count,
      spent: c.spent,
      last: c.lastDate ? new Date(c.lastDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—',
      tier: c.spent >= 5000 ? 'Gold' : c.spent >= 2000 ? 'Silver' : 'Bronze',
    }))
  } catch { /* leave empty */ }
  loading.value = false
})

const tierTint: Record<string, string> = { Gold: 'gold', Silver: 'slate', Bronze: 'rose' }
</script>

<template>
  <div class="view-anim">
    <PageHead title="Customers" :sub="loading ? 'Loading...' : `${totalCount} customers`">
      <div class="search"><AppIcon name="search" :size="17" /><input placeholder="Search customers…" /></div>
    </PageHead>

    <div v-if="loading" class="empty" style="padding:60px 0">Loading customers...</div>

    <template v-else>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="users"  tint="blue"   label="Total customers" :value="String(totalCount)" />
        <StatCard icon="star"   tint="gold"   label="Repeat rate"     value="—" />
        <StatCard icon="dollar" tint="green"  label="Avg. order value" :value="fmt(totalCount > 0 ? customers.reduce((s,c) => s + c.spent, 0) / customers.reduce((s,c) => s + c.orders, 0) : 0)" />
        <StatCard icon="gift"   tint="violet" label="Total spent"      :value="fmt(customers.reduce((s,c) => s + c.spent, 0))" />
      </div>

      <div v-if="customers.length === 0" class="empty" style="padding:60px 0">
        <div class="empty-icon"><AppIcon name="users" :size="32" /></div>
        <h4>No customers yet</h4>
        <p>Customers will appear after they place orders.</p>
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
                  <div :style="{
                    width:'38px',height:'38px',borderRadius:'50%',
                    background:TINTS[tierTint[r.tier]][0],color:TINTS[tierTint[r.tier]][1],
                    display:'grid',placeItems:'center',fontWeight:700,fontSize:'14px',
                    flex:'0 0 38px'
                  }">{{ r.name[0] }}</div>
                  <div>
                    <div class="cell-strong">{{ r.name }}</div>
                  </div>
                </div>
              </td>
              <td>
                <span :style="{
                  display:'inline-block',padding:'3px 12px',borderRadius:'20px',
                  fontSize:'11.5px',fontWeight:700,
                  background:TINTS[tierTint[r.tier]][0],
                  color:TINTS[tierTint[r.tier]][1]
                }">{{ r.tier }}</span>
              </td>
              <td class="cell-mut">{{ r.orders }}</td>
              <td class="cell-mut">{{ r.last }}</td>
              <td class="right" style="font-weight:800;font-family:var(--font-head)">{{ fmt(r.spent) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>