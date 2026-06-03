<script setup lang="ts">
import { computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import DatePill from '@/components/DatePill.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const months = ['Dec','Jan','Feb','Mar','Apr','May']
const revenue = [42,55,61,78,71,92]

const channels = [
  { l:'Marketplace',     v:48, c:'#16A34A' },
  { l:'WhatsApp Store',  v:31, c:'#0e8e7f' },
  { l:'Direct link',     v:14, c:'#3B82F6' },
  { l:'Referrals',       v:7,  c:'#8B5CF6' },
]
</script>

<template>
  <div class="view-anim">
    <PageHead title="Analytics" sub="Performance trends across your store">
      <DatePill />
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar" tint="green"  label="Revenue (6mo)"    :value="fmt(399000,{decimals:0})" delta="22%"  :up="true" />
      <StatCard icon="chart"  tint="blue"   label="Conversion rate" value="3.8%"                       delta="0.6%" :up="true" />
      <StatCard icon="cart"   tint="violet" label="Avg. basket"     :value="fmt(264)"                 delta="6.1%" :up="true" />
      <StatCard icon="users"  tint="gold"   label="New vs returning" value="62 / 38"                  foot="% split" delta="—" :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1.5fr 1fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Revenue by month</h3>
          <div class="seg"><button class="on">Revenue</button><button>Orders</button></div>
        </div>
        <BarChart :data="revenue" :labels="months" />
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Sales by channel</h3></div>
        <div v-for="s in channels" :key="s.l" style="padding:11px 0;border-bottom:1px solid var(--border-2)">
          <div class="between" style="margin-bottom:7px">
            <span style="font-weight:600;font-size:13.5px">{{ s.l }}</span>
            <span class="cell-strong">{{ s.v }}%</span>
          </div>
          <div class="bar"><span :style="{width:`${s.v}%`,background:s.c}" /></div>
        </div>
      </div>
    </div>
  </div>
</template>
