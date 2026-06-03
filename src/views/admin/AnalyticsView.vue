<script setup lang="ts">
import { computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { revenueSources, adminGmv, adminMonths } from '@/data/admin'
import StatCard from '@/components/StatCard.vue'
import BarChart from '@/components/BarChart.vue'
import DatePill from '@/components/DatePill.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)
const total    = revenueSources.reduce((s, r) => s + r.amt, 0)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Where platform revenue comes from</p>
      <DatePill />
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="dollar" tint="green"  label="GMV (6mo)"    :value="fmt(1793000,{decimals:0})" delta="22%" :up="true" />
      <StatCard icon="chart"  tint="blue"   label="Net revenue"  :value="fmt(125560,{decimals:0})"  delta="18.6%" :up="true" />
      <StatCard icon="crown"  tint="violet" label="MRR"          :value="fmt(42690,{decimals:0})"   delta="9%"    :up="true" />
      <StatCard icon="up"     tint="gold"   label="ARR run-rate" :value="fmt(512280,{decimals:0})"  delta="14%"   :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1.5fr 1fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>GMV by month</h3>
          <div class="seg"><button class="on">GMV</button><button>Revenue</button></div>
        </div>
        <BarChart :data="adminGmv" :labels="adminMonths" />
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>Revenue sources</h3>
          <span class="muted" style="font-size:13px">{{ fmt(total, {decimals:0}) }}</span>
        </div>
        <div v-for="s in revenueSources" :key="s.l" style="padding:10px 0;border-bottom:1px solid var(--border-2)">
          <div class="between" style="margin-bottom:7px">
            <span style="font-weight:600;font-size:13.5px">{{ s.l }}</span>
            <span class="cell-strong">
              {{ fmt(s.amt, {decimals:0}) }}
              <span class="muted" style="font-weight:500">({{ s.v }}%)</span>
            </span>
          </div>
          <div class="bar"><span :style="{width:`${s.v * 2.6}%`,background:s.c}" /></div>
        </div>
      </div>
    </div>
  </div>
</template>
