<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import { copyToClipboard } from '@/utils/clipboard'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

// Derive referral code from session
const session = (() => { try { return JSON.parse(localStorage.getItem('kinta_session') ?? '{}') } catch { return {} } })()
const firstName = (session?.firstName ?? 'FRIEND') as string
const refCode   = `KNT-${firstName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)}`
const refLink   = `kinta.shop/r/${refCode}`

const copied = ref(false)
async function copyLink() {
  // Only claim success when the copy actually happened.
  const ok = await copyToClipboard(`https://${refLink}`)
  copied.value = ok
  if (ok) setTimeout(() => { copied.value = false }, 1800)
}

function shareWhatsApp() {
  window.open(`https://wa.me/?text=Hey! 👋 Join me on KINTA — Ghana's fastest-growing marketplace. Sign up with my link and we both earn! 🛒%0Ahttps://${refLink}`, '_blank')
}
function shareTwitter() {
  window.open(`https://twitter.com/intent/tweet?text=Shopping+on+KINTA+marketplace+is+🔥+Use+my+referral+link+and+get+started%3A+https%3A%2F%2F${encodeURIComponent(refLink)}`, '_blank')
}
function shareEmail() {
  window.open(`mailto:?subject=Join me on KINTA marketplace 🛒&body=Hey!%0A%0AI've been shopping on KINTA and it's amazing. Use my link to sign up and we both earn rewards!%0A%0Ahttps://${refLink}%0A%0AYou'll get access to verified sellers, escrow-protected purchases and same-day delivery. 🎉`, '_blank')
}
function shareWhatsAppDirect() {
  window.open(`https://wa.me/?text=https://${refLink}`, '_blank')
}

// Seed referred friends data
const allRefs = [
  { name: 'Abena Mensah',   status: 'active',  joined: 'Jun 12', orders: 4,  earned: 32.50 },
  { name: 'Kofi Acheampong',status: 'active',  joined: 'Jun 8',  orders: 7,  earned: 61.00 },
  { name: 'Ama Darko',      status: 'active',  joined: 'May 29', orders: 2,  earned: 14.75 },
  { name: 'Kweku Asante',   status: 'pending', joined: 'Jun 17', orders: 0,  earned: 0      },
  { name: 'Selorm Tetteh',  status: 'active',  joined: 'May 20', orders: 5,  earned: 44.20 },
  { name: 'Nana Adjei',     status: 'pending', joined: 'Jun 18', orders: 0,  earned: 0      },
]

const showAll    = ref(false)
const displayed  = computed(() => showAll.value ? allRefs : allRefs.slice(0, 4))
const totalEarned  = allRefs.reduce((s, r) => s + r.earned, 0)
const activeCount  = allRefs.filter(r => r.status === 'active').length
const pendingCount = allRefs.filter(r => r.status === 'pending').length

// Current tier logic
const tier = computed(() => {
  if (activeCount >= 10) return { name: 'Gold',   color: '#F59E0B', next: null,   target: 10 }
  if (activeCount >= 5)  return { name: 'Silver', color: '#94a3b8', next: 'Gold', target: 10 }
  return                        { name: 'Bronze', color: '#C77C48', next: 'Silver', target: 5 }
})
const tierProgress = computed(() => Math.min(100, (activeCount / (tier.value.target)) * 100))

// How it works steps
const steps = [
  { icon: 'send',    tint: 'blue',   title: 'Share your link', desc: 'Send your unique KINTA referral link to friends, family or followers.' },
  { icon: 'users',   tint: 'violet', title: 'They sign up',    desc: 'Your friend creates a KINTA account using your link.' },
  { icon: 'wallet',  tint: 'green',  title: 'You earn 5%',     desc: 'Earn 5% on every order they place — forever, with no cap.' },
]
</script>

<template>
  <div class="view-anim">

    <!-- ── Hero card ──────────────────────────────────────────────────────────── -->
    <div class="ref-hero">
      <div class="ref-hero-bg" aria-hidden="true">
        <div class="ref-orb ref-orb1" /><div class="ref-orb ref-orb2" />
      </div>
      <div class="ref-hero-inner">

        <div class="ref-hero-left">
          <div class="ref-badge">
            <AppIcon name="gift" :size="14" style="color:#4ade80" />
            Referral Program
          </div>
          <h1 class="ref-headline">Invite friends,<br>earn forever</h1>
          <p class="ref-sub">Share your link — earn <strong>5% on every order</strong> your referrals place on KINTA. No limit, no expiry.</p>

          <!-- Link box -->
          <div class="ref-link-box">
            <div class="ref-link-url">
              <AppIcon name="globe" :size="14" style="color:rgba(255,255,255,.45);flex:0 0 auto" />
              <span>{{ refLink }}</span>
            </div>
            <button class="ref-copy-btn" @click="copyLink">
              <AppIcon :name="copied ? 'check' : 'copy'" :size="14" />
              {{ copied ? 'Copied!' : 'Copy' }}
            </button>
          </div>

          <!-- Share row -->
          <div class="ref-share-row">
            <span style="font-size:12.5px;color:rgba(255,255,255,.45);font-weight:600">Share via</span>
            <button class="ref-share-pill ref-wa" @click="shareWhatsApp">
              <AppIcon name="whatsapp" :size="14" /> WhatsApp
            </button>
            <button class="ref-share-pill ref-tw" @click="shareTwitter">
              <AppIcon name="zap" :size="14" /> Twitter / X
            </button>
            <button class="ref-share-pill ref-em" @click="shareEmail">
              <AppIcon name="mail" :size="14" /> Email
            </button>
          </div>
        </div>

        <!-- Right: tier card -->
        <div class="ref-tier-card">
          <div class="ref-tier-top">
            <div>
              <div style="font-size:12px;color:rgba(255,255,255,.5);font-weight:600;margin-bottom:4px">Your referral earnings</div>
              <div style="font-family:var(--font-head);font-size:36px;font-weight:900;color:#fff">{{ fmt(totalEarned) }}</div>
            </div>
            <div class="ref-tier-badge" :style="{ background: `${tier.color}22`, color: tier.color, borderColor: `${tier.color}44` }">
              <AppIcon name="crown" :size="13" />
              {{ tier.name }}
            </div>
          </div>

          <div class="ref-tier-stats">
            <div class="ref-tier-stat">
              <div class="ref-tier-stat-n">{{ allRefs.length }}</div>
              <div class="ref-tier-stat-l">Referred</div>
            </div>
            <div class="ref-tier-stat-div" />
            <div class="ref-tier-stat">
              <div class="ref-tier-stat-n">{{ activeCount }}</div>
              <div class="ref-tier-stat-l">Active</div>
            </div>
            <div class="ref-tier-stat-div" />
            <div class="ref-tier-stat">
              <div class="ref-tier-stat-n">{{ pendingCount }}</div>
              <div class="ref-tier-stat-l">Pending</div>
            </div>
          </div>

          <div v-if="tier.next" style="margin-top:14px">
            <div style="display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.45);margin-bottom:6px">
              <span>Progress to {{ tier.next }}</span>
              <span>{{ activeCount }} / {{ tier.target }}</span>
            </div>
            <div style="height:6px;background:rgba(255,255,255,.1);border-radius:4px;overflow:hidden">
              <div style="height:100%;border-radius:4px;background:linear-gradient(90deg,#4ade80,#22c55e);transition:width .5s"
                :style="{ width: `${tierProgress}%` }" />
            </div>
            <div style="font-size:11.5px;color:rgba(255,255,255,.35);margin-top:6px">
              {{ tier.target - activeCount }} more active referrals to reach {{ tier.next }}
            </div>
          </div>
          <div v-else style="margin-top:14px;font-size:12.5px;color:#4ade80;font-weight:600">
            🏆 You've reached the highest tier!
          </div>
        </div>

      </div>
    </div>

    <!-- ── How it works ───────────────────────────────────────────────────────── -->
    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <h3 style="margin:0 0 20px;font-size:16px;font-weight:800">How it works</h3>
      <div class="ref-steps">
        <div v-for="(step, i) in steps" :key="i" class="ref-step">
          <div class="ref-step-num">{{ i + 1 }}</div>
          <AppTile :icon="step.icon" :tint="step.tint" :size="48" :radius="14" />
          <div class="ref-step-title">{{ step.title }}</div>
          <div class="ref-step-desc">{{ step.desc }}</div>
          <div v-if="i < steps.length - 1" class="ref-step-arrow">
            <AppIcon name="chevR" :size="20" style="color:var(--muted-2)" />
          </div>
        </div>
      </div>
    </div>

    <!-- ── Your referrals table ───────────────────────────────────────────────── -->
    <div class="card">
      <div class="bw-txn-header" style="padding:20px 24px 16px">
        <div>
          <h3 style="font-size:16px;font-weight:800;margin:0">Your Referrals</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">Friends who joined using your link</p>
        </div>
        <button class="btn btn-primary btn-sm" @click="shareWhatsApp">
          <AppIcon name="send" :size="14" /> Invite more
        </button>
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th>Friend</th>
            <th>Status</th>
            <th>Joined</th>
            <th>Orders</th>
            <th class="right">You earned</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in displayed" :key="r.name">
            <td>
              <div style="display:flex;align-items:center;gap:10px">
                <div class="ref-av">{{ r.name[0] }}</div>
                <span class="cell-strong">{{ r.name }}</span>
              </div>
            </td>
            <td><AppBadge :status="r.status === 'active' ? 'active' : 'Pending'" /></td>
            <td class="cell-mut">{{ r.joined }}</td>
            <td class="cell-mut">{{ r.orders }}</td>
            <td class="right">
              <span :style="{ color: r.earned ? '#15803d' : 'var(--muted-2)', fontWeight: r.earned ? '800' : '400', fontFamily: r.earned ? 'var(--font-head)' : 'inherit' }">
                {{ r.earned ? `+${fmt(r.earned)}` : '—' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="!showAll && allRefs.length > 4" style="text-align:center;padding:14px 0">
        <button class="btn btn-ghost btn-sm" @click="showAll = true">
          View all {{ allRefs.length }} referrals
        </button>
      </div>
      <div v-else-if="showAll" style="text-align:center;padding:14px 0">
        <button class="btn btn-ghost btn-sm" @click="showAll = false">Show less</button>
      </div>
    </div>

    <!-- ── Reward tiers ───────────────────────────────────────────────────────── -->
    <div class="card card-pad" style="margin-top:var(--gap)">
      <h3 style="margin:0 0 16px;font-size:16px;font-weight:800">Reward Tiers</h3>
      <div class="ref-tiers">
        <div
          v-for="t in [
            { name:'Bronze', icon:'🥉', min:1,  max:4,  pct:'5%',  color:'#C77C48' },
            { name:'Silver', icon:'🥈', min:5,  max:9,  pct:'5%',  color:'#94a3b8', bonus:'Priority support' },
            { name:'Gold',   icon:'🥇', min:10, max:null, pct:'5%', color:'#F59E0B', bonus:'5% + monthly bonus payout' },
          ]"
          :key="t.name"
          class="ref-tier-row"
          :class="{ 'ref-tier-active': tier.name === t.name }"
        >
          <span class="ref-tier-icon">{{ t.icon }}</span>
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:14px;color:var(--ink)">{{ t.name }}</div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:2px">
              {{ t.max ? `${t.min}–${t.max} active referrals` : `${t.min}+ active referrals` }}
              <span v-if="t.bonus" class="ref-tier-bonus">· {{ t.bonus }}</span>
            </div>
          </div>
          <div style="font-family:var(--font-head);font-size:18px;font-weight:900" :style="{ color: t.color }">{{ t.pct }}</div>
          <div v-if="tier.name === t.name" class="ref-current-badge">Current</div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* ── Hero ────────────────────────────────────────────────────────────────────── */
.ref-hero {
  position: relative;
  background: linear-gradient(140deg, #0a1628 0%, #0f2d4f 45%, #0a3d1a 80%, #16a34a 100%);
  border-radius: var(--r-xl);
  overflow: hidden;
  margin-bottom: var(--gap);
}
.ref-hero-bg { position: absolute; inset: 0; pointer-events: none; }
.ref-orb { position: absolute; border-radius: 50%; }
.ref-orb1 { width:360px;height:360px;top:-100px;right:-80px;background:radial-gradient(circle,rgba(74,222,128,.18),transparent 70%); }
.ref-orb2 { width:240px;height:240px;bottom:-80px;left:10%;background:radial-gradient(circle,rgba(59,130,246,.1),transparent 70%); }
.ref-hero-inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 32px;
  padding: 36px 36px 32px;
  align-items: start;
}
.ref-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(74,222,128,.12);
  border: 1px solid rgba(74,222,128,.25);
  color: #4ade80;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 12px;
  border-radius: 30px;
  margin-bottom: 16px;
}
.ref-headline {
  font-family: var(--font-head);
  font-size: 34px;
  font-weight: 900;
  color: #fff;
  line-height: 1.15;
  letter-spacing: -.03em;
  margin: 0 0 12px;
}
.ref-sub {
  font-size: 14px;
  color: rgba(255,255,255,.55);
  line-height: 1.65;
  margin: 0 0 22px;
  max-width: 420px;
}
.ref-sub strong { color: rgba(255,255,255,.9); }

.ref-link-box {
  display: flex;
  align-items: center;
  background: rgba(255,255,255,.06);
  border: 1px solid rgba(255,255,255,.14);
  border-radius: 12px;
  padding: 10px 10px 10px 14px;
  gap: 10px;
  margin-bottom: 18px;
}
.ref-link-url {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: rgba(255,255,255,.85);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ref-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: opacity var(--t-fast);
  flex: 0 0 auto;
  white-space: nowrap;
}
.ref-copy-btn:hover { opacity: .88; }

.ref-share-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ref-share-pill {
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
  transition: opacity .15s, transform .15s;
}
.ref-share-pill:hover { opacity: .85; transform: translateY(-1px); }
.ref-wa { background: #25d366; color: #fff; border-color: #25d366; }
.ref-tw { background: #1d9bf0; color: #fff; border-color: #1d9bf0; }
.ref-em { background: rgba(255,255,255,.1); color: rgba(255,255,255,.85); }

/* Tier card (right side of hero) */
.ref-tier-card {
  background: rgba(255,255,255,.06);
  border: 1px solid rgba(255,255,255,.1);
  border-radius: 16px;
  padding: 22px;
}
.ref-tier-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.ref-tier-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid;
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
  flex: 0 0 auto;
}
.ref-tier-stats { display: flex; align-items: center; gap: 0; background: rgba(255,255,255,.06); border-radius: 10px; overflow: hidden; }
.ref-tier-stat { flex: 1; text-align: center; padding: 12px 8px; }
.ref-tier-stat-n { font-family: var(--font-head); font-size: 22px; font-weight: 900; color: #fff; }
.ref-tier-stat-l { font-size: 11px; color: rgba(255,255,255,.4); font-weight: 600; margin-top: 2px; }
.ref-tier-stat-div { width: 1px; height: 40px; background: rgba(255,255,255,.1); }

/* ── How it works ────────────────────────────────────────────────────────────── */
.ref-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  position: relative;
}
.ref-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 16px 24px;
  position: relative;
}
.ref-step-num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  display: grid;
  place-items: center;
  margin-bottom: 12px;
}
.ref-step-title { font-size: 14px; font-weight: 800; color: var(--ink); margin: 12px 0 6px; }
.ref-step-desc  { font-size: 13px; color: var(--muted); line-height: 1.55; }
.ref-step-arrow { position: absolute; right: -12px; top: 50%; transform: translateY(-50%); z-index: 1; }

/* ── Referrals table ─────────────────────────────────────────────────────────── */
.ref-av {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  flex: 0 0 32px;
  background: var(--green-50);
  color: var(--accent);
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 13px;
}

/* ── Reward tiers ────────────────────────────────────────────────────────────── */
.ref-tiers { display: flex; flex-direction: column; gap: 10px; }
.ref-tier-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: var(--r-lg);
  border: 1.5px solid var(--border);
  transition: border-color .15s, background .15s;
}
.ref-tier-active {
  border-color: var(--accent);
  background: var(--green-50);
}
.ref-tier-icon { font-size: 22px; flex: 0 0 auto; }
.ref-tier-bonus { color: var(--accent); font-weight: 600; }
.ref-current-badge {
  background: var(--accent);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 6px;
  flex: 0 0 auto;
}

@media (max-width: 900px) {
  .ref-hero-inner { grid-template-columns: 1fr; }
  .ref-steps { grid-template-columns: 1fr; gap: 16px; }
  .ref-step-arrow { display: none; }
}
</style>
