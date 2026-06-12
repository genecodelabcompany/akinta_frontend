<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { referralsService } from '@/services/referrals'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const copied = ref(false)

const summary = ref<any>({ code: null, totalEarned: 0, referredCount: 0, convertedCount: 0, conversionRate: 0, transactions: [] })
const link = computed(() => (summary.value.code ? `kinta.shop/r/${summary.value.code}` : '—'))

async function load() {
  try {
    summary.value = await referralsService.mySummary()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  }
}
onMounted(load)

function copy() {
  if (!summary.value.code) return
  navigator.clipboard?.writeText(link.value).catch(() => {})
  copied.value = true
  setTimeout(() => { copied.value = false }, 1500)
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Referrals" sub="Earn rewards when people you invite join and transact" />

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="gift" tint="violet" label="Referral earnings" :value="fmt(summary.totalEarned)" delta="" :up="true" />
      <StatCard icon="users" tint="blue" label="People referred" :value="String(summary.referredCount)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Converted" :value="String(summary.convertedCount)" delta="" :up="true" />
      <StatCard icon="star" tint="gold" label="Conversion" :value="`${summary.conversionRate}%`" delta="" :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1fr 1.4fr;align-items:start">
      <div class="card card-pad" style="background:linear-gradient(150deg,#0F172A,#14223f);color:#fff;border:none">
        <div style="font-size:13px;color:#93a4c0">Your referral link</div>
        <div class="between" style="margin-top:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px 14px">
          <span style="font-weight:600;font-size:14px">{{ link }}</span>
          <button class="btn btn-sm" style="background:var(--accent);color:#fff" :disabled="!summary.code" @click="copy">
            {{ copied ? 'Copied!' : 'Copy' }}
          </button>
        </div>
        <div style="margin-top:18px;font-size:13px;color:#93a4c0">Your code</div>
        <div style="font-size:26px;font-weight:800;font-family:var(--font-head);margin-top:2px">{{ summary.code || '—' }}</div>
        <div style="font-size:12.5px;color:#7e90ac;margin-top:4px">Share it — you earn when invitees transact</div>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Invited people</h3></div>
        <table v-if="summary.transactions.length" class="tbl">
          <thead>
            <tr><th>Name</th><th>Status</th><th>Joined</th><th class="right">You earned</th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in summary.transactions" :key="i">
              <td class="cell-strong">{{ r.name }}</td>
              <td><AppBadge :status="r.status === 'CREDITED' ? 'active' : 'Pending'" /></td>
              <td class="muted">{{ new Date(r.joined).toLocaleDateString() }}</td>
              <td class="right cell-strong">{{ r.earned ? fmt(r.earned) : '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="cell-mut" style="padding:24px 0;text-align:center">No referrals yet — share your link to get started.</p>
      </div>
    </div>
  </div>
</template>
