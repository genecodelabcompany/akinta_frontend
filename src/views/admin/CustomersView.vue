<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { customersList, TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)
const search   = ref('')
const tierTint: Record<string,string> = { Gold:'gold', Silver:'slate', Bronze:'rose' }

const list = computed(() =>
  search.value ? customersList.filter(c => c.name.toLowerCase().includes(search.value.toLowerCase())) : customersList
)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">All registered users across Africa</p>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search customers…" /></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="users"  tint="blue"   label="Total users"    value="284,000" delta="22%"  :up="true" />
      <StatCard icon="star"   tint="gold"   label="Active 30d"     value="186,200" delta="18%"  :up="true" />
      <StatCard icon="dollar" tint="green"  label="Avg. LTV"       :value="fmt(1240)" delta="8%" :up="true" />
      <StatCard icon="gift"   tint="violet" label="Retention rate" value="74%"     delta="3.2%" :up="true" />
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
