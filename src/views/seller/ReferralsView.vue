<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const copied = ref(false)

const referrals = [
  { n: 'Selina Stores',   s: 'active',  d: 'May 17', e: 45  },
  { n: 'Top Notch Phones',s: 'active',  d: 'May 12', e: 120 },
  { n: 'Beauty Hub',      s: 'active',  d: 'May 4',  e: 88  },
  { n: 'Manny Mart',      s: 'pending', d: 'May 18', e: 0   },
]

function copy() {
  navigator.clipboard?.writeText('kinta.shop/r/BOSSWEAR').catch(() => {})
  copied.value = true
  setTimeout(() => { copied.value = false }, 1500)
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Referrals" sub="Earn up to 5% when businesses you invite start selling" />

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="gift"   tint="violet" label="Referral earnings"  :value="fmt(640)" delta="12%"    :up="true" />
      <StatCard icon="users"  tint="blue"   label="Sellers referred"   value="12"         delta="3 new" :up="true" />
      <StatCard icon="cart"   tint="green"  label="Customers referred" value="84"         delta="18%"   :up="true" />
      <StatCard icon="star"   tint="gold"   label="Conversion"         value="46%"        delta="5%"    :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1fr 1.4fr;align-items:start">
      <div class="card card-pad" style="background:linear-gradient(150deg,#0F172A,#14223f);color:#fff;border:none">
        <div style="font-size:13px;color:#93a4c0">Your referral link</div>
        <div class="between" style="margin-top:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px 14px">
          <span style="font-weight:600;font-size:14px">kinta.shop/r/BOSSWEAR</span>
          <button class="btn btn-sm" style="background:var(--accent);color:#fff" @click="copy">
            {{ copied ? 'Copied!' : 'Copy' }}
          </button>
        </div>
        <div style="margin-top:18px;font-size:13px;color:#93a4c0">Reward tier</div>
        <div style="font-size:26px;font-weight:800;font-family:var(--font-head);margin-top:2px">5% lifetime</div>
        <div style="font-size:12.5px;color:#7e90ac;margin-top:4px">on every transaction from sellers you invite</div>
      </div>

      <div class="card card-pad">
        <div class="card-head">
          <h3>Invited businesses</h3>
          <a class="link">View all</a>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Business</th><th>Status</th><th>Joined</th><th class="right">You earned</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in referrals" :key="r.n">
              <td class="cell-strong">{{ r.n }}</td>
              <td><AppBadge :status="r.s==='active'?'active':'Pending'" :text="r.s==='active'?'Active':'Pending'" /></td>
              <td class="muted">{{ r.d }}</td>
              <td class="right cell-strong">{{ r.e ? fmt(r.e) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
