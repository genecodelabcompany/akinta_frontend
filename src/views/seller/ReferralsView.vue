<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import { copyToClipboard } from '@/utils/clipboard'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const copied = ref(false)

const LINK = 'kinta.shop/r/BOSSWEAR'

const allReferrals = [
  { n: 'Selina Stores',    s: 'active',  d: 'May 17', e: 45,  type: 'seller'   },
  { n: 'Top Notch Phones', s: 'active',  d: 'May 12', e: 120, type: 'seller'   },
  { n: 'Beauty Hub',       s: 'active',  d: 'May 4',  e: 88,  type: 'seller'   },
  { n: 'Manny Mart',       s: 'pending', d: 'May 18', e: 0,   type: 'seller'   },
  { n: 'Ama Owusu',        s: 'active',  d: 'May 10', e: 22,  type: 'customer' },
  { n: 'Kofi Mensah',      s: 'active',  d: 'May 8',  e: 14,  type: 'customer' },
  { n: 'Zanele Dlamini',   s: 'pending', d: 'May 19', e: 0,   type: 'customer' },
]

const showAll  = ref(false)
const typeFilter = ref<'all' | 'seller' | 'customer'>('all')

const referrals = computed(() => {
  const r = typeFilter.value === 'all'
    ? allReferrals
    : allReferrals.filter(x => x.type === typeFilter.value)
  return showAll.value ? r : r.slice(0, 4)
})

const hasMore = computed(() => {
  const base = typeFilter.value === 'all' ? allReferrals : allReferrals.filter(x => x.type === typeFilter.value)
  return !showAll.value && base.length > 4
})

function copy() {
  void copyAndConfirm()
}

async function copyAndConfirm() {
  // Only claim success when the copy actually happened.
  const ok = await copyToClipboard(LINK)
  copied.value = ok
  if (ok) setTimeout(() => { copied.value = false }, 1500)
}

function shareWhatsApp() {
  window.open(`https://wa.me/?text=Join KINTA marketplace using my link: https://${LINK}`, '_blank')
}

function shareTwitter() {
  window.open(`https://twitter.com/intent/tweet?text=Start selling on KINTA marketplace 🛒 Use my referral link: https://${LINK}`, '_blank')
}

function shareEmail() {
  window.open(`mailto:?subject=Join me on KINTA marketplace&body=Hey! I've been selling on KINTA and it's been great. Sign up using my link and we both benefit: https://${LINK}`, '_blank')
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Referrals" sub="Earn up to 5% when businesses you invite start selling" />

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="gift"  tint="violet" label="Referral earnings"  :value="fmt(640)" delta="12%"    :up="true" />
      <StatCard icon="users" tint="blue"   label="Sellers referred"   value="12"         delta="3 new" :up="true" />
      <StatCard icon="cart"  tint="green"  label="Customers referred" value="84"         delta="18%"   :up="true" />
      <StatCard icon="star"  tint="gold"   label="Conversion"         value="46%"        delta="5%"    :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1fr 1.4fr;align-items:start">

      <!-- Referral link card -->
      <div class="card card-pad" style="background:linear-gradient(150deg,#0F172A,#14223f);color:#fff;border:none">
        <div style="font-size:13px;color:#93a4c0">Your referral link</div>
        <div class="between" style="margin-top:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px 14px">
          <span style="font-weight:600;font-size:14px;word-break:break-all">{{ LINK }}</span>
          <button class="btn btn-sm" style="background:var(--accent);color:#fff;flex:0 0 auto;margin-left:8px" @click="copy">
            {{ copied ? '✓ Copied!' : 'Copy' }}
          </button>
        </div>

        <div style="margin-top:18px;font-size:13px;color:#93a4c0">Reward tier</div>
        <div style="font-size:26px;font-weight:800;font-family:var(--font-head);margin-top:2px">5% lifetime</div>
        <div style="font-size:12.5px;color:#7e90ac;margin-top:4px">on every transaction from sellers you invite</div>

        <!-- Share buttons -->
        <div style="margin-top:20px;font-size:13px;color:#93a4c0;margin-bottom:10px">Share your link</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="share-btn share-wa" @click="shareWhatsApp">
            <AppIcon name="whatsapp" :size="14" /> WhatsApp
          </button>
          <button class="share-btn share-tw" @click="shareTwitter">
            <AppIcon name="zap" :size="14" /> Twitter/X
          </button>
          <button class="share-btn share-em" @click="shareEmail">
            <AppIcon name="mail" :size="14" /> Email
          </button>
        </div>
      </div>

      <!-- Referrals table -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>Invited businesses</h3>
          <div class="center" style="gap:8px">
            <button v-for="f in ['all','seller','customer']" :key="f"
              :class="['btn btn-sm', typeFilter === f ? 'btn-dark' : 'btn-ghost']"
              @click="typeFilter = f as any; showAll = false"
            >{{ f.charAt(0).toUpperCase() + f.slice(1) }}</button>
          </div>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Name</th><th>Type</th><th>Status</th><th>Joined</th><th class="right">You earned</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in referrals" :key="r.n">
              <td class="cell-strong">{{ r.n }}</td>
              <td class="muted" style="text-transform:capitalize">{{ r.type }}</td>
              <td><AppBadge :status="r.s==='active'?'active':'Pending'" :text="r.s==='active'?'Active':'Pending'" /></td>
              <td class="muted">{{ r.d }}</td>
              <td class="right cell-strong" :style="r.e ? 'color:var(--success)' : ''">{{ r.e ? fmt(r.e) : '—' }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="hasMore" style="text-align:center;padding:12px 0 0">
          <button class="btn btn-ghost btn-sm" @click="showAll = true">
            View all {{ allReferrals.length }} referrals
          </button>
        </div>
        <div v-else-if="showAll && allReferrals.length > 4" style="text-align:center;padding:12px 0 0">
          <button class="btn btn-ghost btn-sm" @click="showAll = false">Show less</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.share-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 700;
  border: 1px solid rgba(255,255,255,.15);
  cursor: pointer;
  font-family: inherit;
  transition: opacity var(--t-fast), transform var(--t-fast);
}
.share-btn:hover { opacity: .85; transform: translateY(-1px); }
.share-wa { background: #25d366; color: #fff; border-color: #25d366; }
.share-tw { background: #1d9bf0; color: #fff; border-color: #1d9bf0; }
.share-em { background: rgba(255,255,255,.1); color: #fff; }
</style>
