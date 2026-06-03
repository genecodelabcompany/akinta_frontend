<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminSellers, TINTS as _ } from '@/data/admin'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const search = ref('')
const tab    = ref('All')
const tabs   = ['All','Active','Pending','Suspended']

const sellers = ref(adminSellers.map(s => ({ ...s })))

const list = computed(() => {
  let r = tab.value === 'All' ? sellers.value : sellers.value.filter(s => s.status === tab.value.toLowerCase())
  if (search.value) r = r.filter(s => s.name.toLowerCase().includes(search.value.toLowerCase()))
  return r
})

function approve(name: string) {
  const s = sellers.value.find(s => s.name === name)
  if (s) s.status = 'active'
}

function suspend(name: string) {
  const s = sellers.value.find(s => s.name === name)
  if (s) s.status = 'suspended'
}

const planTint: Record<string, string> = { Pro: 'green', Starter: 'blue', Free: 'slate' }
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Manage every business on KINTA</p>
      <button class="btn btn-primary"><AppIcon name="plus" :size="16" /> Invite seller</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="bag"    tint="green"  label="Total sellers"    value="12,340" delta="14%"  :up="true" />
      <StatCard icon="check"  tint="blue"   label="Active"           value="11,980" delta="12%"  :up="true" />
      <StatCard icon="clock"  tint="gold"   label="Pending approval" value="5"      delta="—"    :up="true" />
      <StatCard icon="x"      tint="rose"   label="Suspended"        value="22"     delta="2.1%" :up="false" />
    </div>

    <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
      <div class="seg">
        <button v-for="t in tabs" :key="t" :class="tab===t?'on':''" @click="tab=t">{{ t }}</button>
      </div>
      <div class="search">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search sellers…" />
      </div>
    </div>

    <div class="card card-pad">
      <table class="tbl">
        <thead>
          <tr>
            <th>Store</th><th>Category</th><th>Plan</th>
            <th>Orders</th><th>Rating</th><th>Joined</th>
            <th>Status</th><th class="right">Revenue</th><th class="right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in list" :key="s.name">
            <td>
              <div class="prod-cell">
                <div :style="{width:'38px',height:'38px',borderRadius:'11px',background:TINTS[s.tint][0],color:TINTS[s.tint][1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'12px',flex:'0 0 38px'}">
                  {{ s.name.split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
                </div>
                <div>
                  <div class="cell-strong">{{ s.name }}</div>
                  <div class="cell-mut">{{ s.orders.toLocaleString() }} orders</div>
                </div>
              </div>
            </td>
            <td>{{ s.cat }}</td>
            <td>
              <span class="badge no-dot" :style="{background:TINTS[planTint[s.plan]][0],color:TINTS[planTint[s.plan]][1]}">{{ s.plan }}</span>
            </td>
            <td>{{ s.orders.toLocaleString() }}</td>
            <td>
              <div class="center" style="gap:4px">
                <AppIcon name="star" :size="13" style="color:#F59E0B" />
                {{ s.rating }}
              </div>
            </td>
            <td class="muted">{{ s.joined }}</td>
            <td><AppBadge :status="s.status" /></td>
            <td class="right cell-strong">{{ fmt(s.rev, {decimals:0}) }}</td>
            <td class="right">
              <div class="center" style="gap:6px;justify-content:flex-end">
                <button v-if="s.status==='pending'" class="btn btn-primary btn-sm" @click="approve(s.name)">
                  <AppIcon name="check" :size="13" /> Approve
                </button>
                <button v-if="s.status==='active'" class="btn btn-ghost btn-sm" style="color:var(--danger)" @click="suspend(s.name)">
                  Suspend
                </button>
                <button v-if="s.status==='suspended'" class="btn btn-primary btn-sm" @click="approve(s.name)">
                  Reinstate
                </button>
                <button class="icon-btn" style="width:34px;height:34px">
                  <AppIcon name="eye" :size="15" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
