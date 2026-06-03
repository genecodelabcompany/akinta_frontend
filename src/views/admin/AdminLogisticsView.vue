<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { deliveryJobs, routes, riderStats, logisticsTxns } from '@/data/logistics'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppTile from '@/components/AppTile.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)
const router   = useRouter()

const activeJobs   = deliveryJobs.filter(j => j.status === 'active').length
const pendingJobs  = deliveryJobs.filter(j => j.status === 'pending').length
const onlineRiders = riderStats.filter(r => r.status === 'active').length
const totalEarnings = logisticsTxns.reduce((s, t) => s + t.earnings, 0)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Platform-wide delivery & logistics operations</p>
      <button class="btn btn-primary" @click="router.push('/logistics/dashboard')">
        <AppIcon name="truck" :size="16" /> Open Logistics Portal
      </button>
    </div>

    <!-- KPI row -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="truck"  tint="gold"   label="Active jobs"      :value="String(activeJobs)"    delta="platform-wide" :up="true" />
      <StatCard icon="users"  tint="blue"   label="Riders online"    :value="String(onlineRiders)"  delta="of {{ riderStats.length }} total"  :up="true" />
      <StatCard icon="box"    tint="violet" label="Pending jobs"     :value="String(pendingJobs)"   delta="awaiting accept" :up="true" />
      <StatCard icon="dollar" tint="green"  label="Rider payouts"    :value="fmt(totalEarnings,{decimals:0})" delta="this week" :up="true" />
    </div>

    <!-- Two columns -->
    <div class="grid" style="grid-template-columns:1.2fr 1fr;align-items:start;gap:var(--gap)">
      <!-- Active jobs -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Live deliveries</h3>
          <span class="muted" style="font-size:13px">{{ activeJobs }} active</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <div
            v-for="j in deliveryJobs.filter(j => j.status === 'active')"
            :key="j.id"
            class="between"
            style="padding:12px;border:1px solid var(--border);border-radius:var(--r-sm)"
          >
            <div class="center" style="gap:12px">
              <div :style="{width:'40px',height:'40px',borderRadius:'10px',background:TINTS[j.tint][0],color:TINTS[j.tint][1],display:'grid',placeItems:'center',flex:'0 0 40px'}">
                <AppIcon :name="j.icon" :size="20" />
              </div>
              <div>
                <div class="cell-strong" style="font-size:13.5px">{{ j.item }}</div>
                <div class="muted" style="font-size:12px">{{ j.from.split(' ')[0] }} → {{ j.to }}</div>
              </div>
            </div>
            <div style="text-align:right">
              <AppBadge :status="j.status" />
              <div class="muted" style="font-size:12px;margin-top:4px">{{ j.distance }} · {{ j.eta }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Riders status + routes -->
      <div style="display:flex;flex-direction:column;gap:var(--gap)">
        <!-- Online riders -->
        <div class="card card-pad">
          <div class="card-head"><h3>Rider status</h3></div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <div v-for="r in riderStats" :key="r.name" class="between" style="padding:10px 0;border-bottom:1px solid var(--border-2)">
              <div class="center" style="gap:10px">
                <img :src="`https://i.pravatar.cc/80?img=${r.avatar}`" :alt="r.name"
                     style="width:36px;height:36px;border-radius:50%;flex:0 0 36px" />
                <div>
                  <div class="cell-strong" style="font-size:13.5px">{{ r.name }}</div>
                  <div class="muted" style="font-size:12px">{{ r.vehicle }}</div>
                </div>
              </div>
              <div style="text-align:right">
                <AppBadge :status="r.status" />
                <div class="muted" style="font-size:12px;margin-top:4px">{{ r.jobs_today }} jobs · {{ fmt(r.earnings_today) }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Active routes -->
        <div class="card card-pad">
          <div class="card-head"><h3>Routes</h3></div>
          <div v-for="r in routes" :key="r.id" style="padding:10px 0;border-bottom:1px solid var(--border-2)">
            <div class="between">
              <div class="cell-strong">{{ r.id }}</div>
              <AppBadge :status="r.status" />
            </div>
            <div class="muted" style="font-size:12.5px;margin-top:4px">
              {{ r.stops_completed }}/{{ r.stops }} stops · {{ r.distance }} · {{ fmt(r.earnings,{decimals:0}) }}
            </div>
            <div style="height:6px;background:var(--border);border-radius:3px;margin-top:8px;overflow:hidden">
              <div :style="{height:'100%',width:`${(r.stops_completed/r.stops)*100}%`,background:'var(--accent)'}" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent transactions -->
    <div class="card card-pad" style="margin-top:var(--gap)">
      <div class="card-head">
        <h3>Rider earnings ledger</h3>
        <a class="link">Export</a>
      </div>
      <table class="tbl">
        <thead>
          <tr><th>Order</th><th>Status</th><th class="right">Earnings</th><th class="right">Bonus</th><th>Date</th></tr>
        </thead>
        <tbody>
          <tr v-for="t in logisticsTxns" :key="t.id">
            <td class="cell-strong">#{{ t.order }}</td>
            <td><AppBadge :status="t.status" /></td>
            <td class="right" style="color:var(--success);font-weight:700">+{{ fmt(t.earnings) }}</td>
            <td class="right" style="color:var(--warning)">{{ t.bonus ? '+' + fmt(t.bonus) : '—' }}</td>
            <td class="muted">{{ t.date }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
