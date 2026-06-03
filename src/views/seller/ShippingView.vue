<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import StatCard from '@/components/StatCard.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const shipments = [
  { id:'KNT12344', item:'White Canvas Sneakers', icon:'bag',  tint:'blue',   customer:'Tunde Bakare',   city:'Lagos, NG',     courier:'KINTA Express', stage:'In transit',      eta:'May 22' },
  { id:'KNT12343', item:'Leather Side Bag',      icon:'bag',  tint:'gold',   customer:'Zanele Dlamini', city:'Johannesburg',  courier:'KINTA Express', stage:'Picked up',       eta:'May 23' },
  { id:'KNT12337', item:'White Canvas Sneakers', icon:'bag',  tint:'blue',   customer:'David Otieno',   city:'Nairobi, KE',   courier:'SpeedDash',     stage:'In transit',      eta:'May 21' },
  { id:'KNT12340', item:"Men's Wrist Watch",     icon:'clock',tint:'violet', customer:'Kofi Mensah',    city:'Accra, GH',     courier:'KINTA Express', stage:'Awaiting pickup', eta:'May 24' },
  { id:'KNT12336', item:'Classic Black T-Shirt', icon:'tag',  tint:'slate',  customer:'Ngozi Eze',      city:'Abuja, NG',     courier:'SpeedDash',     stage:'Awaiting pickup', eta:'May 25' },
]

const stageBadge: Record<string,string> = {
  'In transit': 'Shipped', 'Picked up': 'Processing',
  'Awaiting pickup': 'Pending', 'Delivered': 'Delivered',
}

const zones = ref([
  { z:'Within city (Accra)', fee:15,  days:'1–2 days',  on:true  },
  { z:'Nationwide (Ghana)',  fee:30,  days:'2–4 days',  on:true  },
  { z:'Pan-African',         fee:120, days:'5–9 days',  on:true  },
  { z:'Local pickup',        fee:0,   days:'Same day',  on:false },
])
</script>

<template>
  <div class="view-anim">
    <PageHead title="Shipping & Delivery" sub="Track active shipments and manage delivery zones">
      <div class="center" style="gap:10px">
        <button class="btn btn-ghost"><AppIcon name="settings" :size="16" /> Delivery settings</button>
        <button class="btn btn-primary"><AppIcon name="truck" :size="16" /> Book pickup</button>
      </div>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="truck" tint="blue"  label="In transit"      value="18"       foot="active shipments" delta="—" :up="true" />
      <StatCard icon="clock" tint="gold"  label="Awaiting pickup" value="6"        foot="ready to ship"   delta="—" :up="true" />
      <StatCard icon="check" tint="green" label="Delivered (7d)"  value="142"      delta="12%"            :up="true" />
      <StatCard icon="pkg"   tint="rose"  label="Avg. delivery"   value="2.4 days" delta="0.3d faster"    :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:2fr 1fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Active shipments</h3>
          <div class="search" style="min-width:200px"><AppIcon name="search" :size="17" /><input placeholder="Search shipments…" /></div>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Order</th><th>Destination</th><th>Courier</th><th>Status</th><th class="right">ETA</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in shipments" :key="s.id">
              <td>
                <div class="prod-cell">
                  <AppTile :icon="s.icon" :tint="s.tint" :size="34" />
                  <div>
                    <div class="cell-strong">#{{ s.id }}</div>
                    <div class="cell-mut">{{ s.customer }}</div>
                  </div>
                </div>
              </td>
              <td class="muted">{{ s.city }}</td>
              <td>{{ s.courier }}</td>
              <td><AppBadge :status="stageBadge[s.stage]" :text="s.stage" /></td>
              <td class="right cell-strong">{{ s.eta }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Delivery zones</h3></div>
        <div v-for="z in zones" :key="z.z" class="insight">
          <span class="ico" :style="{background:z.on?'#e3f5ea':'#eef2f7',color:z.on?'#15893f':'#475569'}">
            <AppIcon name="globe" :size="19" />
          </span>
          <div style="flex:1">
            <div class="t1">{{ z.z }}</div>
            <div class="t2">{{ z.fee === 0 ? 'Free' : fmt(z.fee) }} · {{ z.days }}</div>
          </div>
          <ToggleSwitch v-model="z.on" />
        </div>
      </div>
    </div>
  </div>
</template>
