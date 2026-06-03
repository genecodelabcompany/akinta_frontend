<script setup lang="ts">
import { computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { customersList, TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const tierTint: Record<string,string> = { Gold: 'gold', Silver: 'slate', Bronze: 'rose' }
</script>

<template>
  <div class="view-anim">
    <PageHead title="Customers" :sub="`${customersList.length} customers · 412 total this period`">
      <div class="search"><AppIcon name="search" :size="17" /><input placeholder="Search customers…" /></div>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="users"  tint="blue"   label="Total customers" value="412"      delta="16.3%" :up="true" />
      <StatCard icon="star"   tint="gold"   label="Repeat rate"     value="38%"      delta="4.2%"  :up="true" />
      <StatCard icon="dollar" tint="green"  label="Avg. order value" :value="fmt(264)" delta="6.1%" :up="true" />
      <StatCard icon="gift"   tint="violet" label="From referrals"  value="84"       delta="12 new" :up="true" />
    </div>

    <div class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Customer</th><th>Tier</th><th>Orders</th><th>Last order</th><th class="right">Total spent</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r,i) in customersList" :key="i">
            <td>
              <div class="prod-cell">
                <div :style="{
                  width:'38px',height:'38px',borderRadius:'50%',
                  background:TINTS[tierTint[r.tier]][0],color:TINTS[tierTint[r.tier]][1],
                  display:'grid',placeItems:'center',fontWeight:700,fontSize:'14px',
                }">{{ r.name.split(' ').map((w:string)=>w[0]).join('') }}</div>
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
