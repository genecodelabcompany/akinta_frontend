<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { storesService } from '@/services/stores'
import { subscriptionService, type ApiPlan } from '@/services/subscriptions'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)
const yearly   = ref(false)
const loading  = ref(true)

const currentPlan = ref('Free')
const plans = ref<Array<{ name: string; price: number; desc: string; color: string; popular?: boolean; feats: Array<{ t: string; dim?: boolean }>; planId: string }>>([])
const storeId = ref('')

onMounted(async () => {
  try {
    const store = await storesService.myStore()
    storeId.value = store?.id ?? ''

    const [plansRes, subRes] = await Promise.allSettled([
      subscriptionService.getPlans(),
      storeId.value ? subscriptionService.getMySubscription(storeId.value) : Promise.resolve(null),
    ])

    if (plansRes.status === 'fulfilled' && plansRes.value.length) {
      const apiPlans = plansRes.value
      const order = ['Free', 'Starter', 'Pro', 'Enterprise']
      plans.value = apiPlans
        .sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
        .map(plan => ({
          name: plan.name,
          price: Number(plan.price),
          desc: plan.name === 'Free' ? 'Perfect for testing the waters' :
                plan.name === 'Starter' ? 'Great for new entrepreneurs' :
                plan.name === 'Pro' ? 'For serious sellers scaling up' :
                'For high-volume businesses',
          color: plan.name === 'Free' ? '#64748B' :
                 plan.name === 'Starter' ? '#3B82F6' :
                 plan.name === 'Pro' ? '#16A34A' : '#F59E0B',
          popular: plan.name === 'Pro',
          planId: plan.id,
          feats: (plan.features ?? []).map((f: string) => ({ t: f })),
        }))
    } else {
      // Fallback to hardcoded if no plans in DB
      plans.value = [
        { name: 'Free', price: 0, desc: 'Perfect for testing the waters', color: '#64748B', planId: 'free', feats: [{ t: 'Up to 20 products' }, { t: '5% transaction fee' }, { t: 'WhatsApp catalog' }, { t: 'Community support' }, { t: 'Basic analytics', dim: true }, { t: 'AI tools', dim: true }] },
        { name: 'Starter', price: 49, desc: 'Great for new entrepreneurs', color: '#3B82F6', planId: 'starter', feats: [{ t: 'Up to 200 products' }, { t: '3.5% transaction fee' }, { t: 'AI product descriptions' }, { t: 'Basic analytics' }, { t: 'Email support' }, { t: 'Broadcast & automation', dim: true }] },
        { name: 'Pro', price: 149, desc: 'For serious sellers scaling up', color: '#16A34A', popular: true, planId: 'pro', feats: [{ t: 'Unlimited products' }, { t: '2% transaction fee' }, { t: 'All AI tools' }, { t: 'Broadcasts & automation' }, { t: 'Priority support' }, { t: 'Sourcing access' }] },
        { name: 'Enterprise', price: 399, desc: 'For high-volume businesses', color: '#F59E0B', planId: 'enterprise', feats: [{ t: 'Everything in Pro' }, { t: '1% transaction fee' }, { t: 'Dedicated account manager' }, { t: 'Custom integrations' }, { t: 'Team accounts (5 seats)' }, { t: 'SLA & onboarding' }] },
      ]
    }

    if (subRes.status === 'fulfilled' && (subRes.value as any)?.plan?.name) {
      currentPlan.value = (subRes.value as any).plan.name
    }
  } catch { /* leave with defaults */ }
  loading.value = false
})

function planPrice(p: typeof plans.value[0]) {
  if (p.price === 0) return 0
  return yearly.value ? Math.round(p.price * 0.8) : p.price
}

const showModal   = ref(false)
const targetPlan  = ref<typeof plans.value[0] | null>(null)
const confirming  = ref(false)
const confirmed   = ref(false)
const modalError  = ref('')

type Action = 'upgrade' | 'downgrade' | 'sales'

function getAction(p: typeof plans.value[0]): Action {
  const order = ['Free', 'Starter', 'Pro', 'Enterprise']
  const cur = order.indexOf(currentPlan.value)
  const tgt = order.indexOf(p.name)
  if (p.name === 'Enterprise') return 'sales'
  return tgt > cur ? 'upgrade' : 'downgrade'
}

function openPlan(p: typeof plans.value[0]) {
  if (p.name === currentPlan.value) return
  if (p.name === 'Enterprise') {
    window.open('mailto:sales@kinta.shop?subject=Enterprise Plan Inquiry', '_blank')
    return
  }
  targetPlan.value = p
  confirmed.value  = false
  confirming.value = false
  modalError.value = ''
  showModal.value  = true
}

async function confirmPlan() {
  if (!targetPlan.value || !storeId.value) return
  confirming.value = true
  modalError.value = ''
  try {
    await subscriptionService.subscribe(targetPlan.value.planId, storeId.value, 'wallet')
    currentPlan.value = targetPlan.value.name
    confirmed.value   = true
    await new Promise(r => setTimeout(r, 1200))
    showModal.value   = false
  } catch (e: any) {
    modalError.value = e?.response?.data?.message ?? 'Failed to change plan. Please try again.'
  } finally {
    confirming.value = false
  }
}

function closeModal() { if (!confirming.value) showModal.value = false }

const modalAction = computed(() => targetPlan.value ? getAction(targetPlan.value) : 'upgrade')
const isUpgrade   = computed(() => modalAction.value === 'upgrade')
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="empty" style="padding:80px 0">Loading plans...</div>

    <template v-else>
      <div class="sv-header">
        <div class="sv-header-inner">
          <div class="sv-current-badge">
            <AppIcon name="crown" :size="14" style="color:#F59E0B" />
            Currently on <strong>{{ currentPlan }} plan</strong>
          </div>
          <h2 class="sv-title">Simple, transparent pricing</h2>
          <p class="sv-sub">Start free, upgrade as you grow. No hidden fees, cancel anytime.</p>
          <div class="sv-toggle">
            <button :class="['sv-toggle-btn', !yearly ? 'on' : '']" @click="yearly = false">Monthly</button>
            <button :class="['sv-toggle-btn', yearly ? 'on' : '']" @click="yearly = true">
              Yearly
              <span class="sv-save-pill">Save 20%</span>
            </button>
          </div>
        </div>
      </div>

      <div class="sv-grid">
        <div v-for="p in plans" :key="p.name" :class="['sv-card', p.popular ? 'sv-card--popular' : '', p.name === currentPlan ? 'sv-card--current' : '']">
          <div v-if="p.popular" class="sv-popular-label"><AppIcon name="zap" :size="12" /> Most popular</div>
          <div class="sv-card-header">
            <div class="sv-plan-dot" :style="{ background: p.color }" />
            <div class="sv-plan-name">{{ p.name }}</div>
            <div class="sv-plan-desc">{{ p.desc }}</div>
          </div>
          <div class="sv-price-block">
            <div class="sv-price">
              <span v-if="p.price !== 0" class="sv-price-currency">GH₵</span>
              <span class="sv-price-num">{{ p.price === 0 ? 'Free' : planPrice(p) }}</span>
            </div>
            <div v-if="p.price !== 0" class="sv-price-period">/ month{{ yearly ? ' (billed annually)' : '' }}</div>
            <div v-else class="sv-price-period">forever</div>
          </div>
          <div class="sv-divider" />
          <ul class="sv-features">
            <li v-for="f in p.feats" :key="f.t" :class="['sv-feat', f.dim ? 'sv-feat--dim' : '']">
              <div class="sv-feat-check" :style="{ background: f.dim ? 'var(--surface-3)' : `${p.color}18`, color: f.dim ? 'var(--muted-2)' : p.color }">
                <AppIcon :name="f.dim ? 'x' : 'check'" :size="11" />
              </div>
              {{ f.t }}
            </li>
          </ul>
          <div class="sv-cta-wrap">
            <button v-if="p.name === currentPlan" class="sv-btn sv-btn--current" disabled>
              <AppIcon name="check" :size="15" /> Current plan
            </button>
            <button v-else-if="p.popular && getAction(p) === 'upgrade'" class="sv-btn sv-btn--primary" @click="openPlan(p)">
              Upgrade to {{ p.name }} →
            </button>
            <button v-else-if="p.name === 'Enterprise'" class="sv-btn sv-btn--dark" @click="openPlan(p)">Contact sales</button>
            <button v-else-if="getAction(p) === 'upgrade'" class="sv-btn sv-btn--ghost" @click="openPlan(p)">Upgrade to {{ p.name }}</button>
            <button v-else class="sv-btn sv-btn--ghost sv-btn--warn" @click="openPlan(p)">
              {{ p.price === 0 ? 'Downgrade to Free' : `Switch to ${p.name}` }}
            </button>
          </div>
          <p v-if="p.price !== 0 && yearly" class="sv-savings">
            <AppIcon name="zap" :size="12" style="color:#F59E0B" />
            Save {{ fmt(p.price * 0.2 * 12, { decimals: 0 }) }}/year with annual billing
          </p>
        </div>
      </div>

      <div class="sv-trust">
        <div class="sv-trust-item"><AppIcon name="shield" :size="18" style="color:var(--accent)" /><span>Cancel anytime</span></div>
        <div class="sv-trust-item"><AppIcon name="zap"    :size="18" style="color:#F59E0B" /><span>Upgrade instantly</span></div>
        <div class="sv-trust-item"><AppIcon name="users"  :size="18" style="color:#3B82F6" /><span>Trusted by sellers</span></div>
        <div class="sv-trust-item"><AppIcon name="check"  :size="18" style="color:#8B5CF6" /><span>30-day guarantee</span></div>
      </div>
    </template>

    <!-- Plan change modal -->
    <Teleport to="body">
      <template v-if="showModal && targetPlan">
        <div class="modal-scrim" @click="closeModal" />
        <div class="modal-wrap">
          <div class="modal-card pm-modal">
            <div v-if="confirmed" class="pm-success">
              <div class="pm-success-icon"><AppIcon name="check" :size="32" style="color:#fff" /></div>
              <h3>Plan {{ isUpgrade ? 'upgraded' : 'changed' }}!</h3>
              <p class="muted">You're now on the <strong>{{ targetPlan.name }}</strong> plan.</p>
            </div>
            <template v-else>
              <div class="between" style="margin-bottom:20px">
                <h3 class="pm-title">{{ isUpgrade ? 'Upgrade' : 'Change' }} plan</h3>
                <button class="icon-btn" @click="closeModal" :disabled="confirming"><AppIcon name="x" /></button>
              </div>
              <div class="pm-plan-row" :style="{ borderColor: targetPlan.color + '40' }">
                <div class="pm-plan-dot" :style="{ background: targetPlan.color }" />
                <div style="flex:1">
                  <div class="pm-plan-name">{{ targetPlan.name }}</div>
                  <div class="pm-plan-desc">{{ targetPlan.desc }}</div>
                </div>
                <div class="pm-plan-price">
                  <span v-if="targetPlan.price === 0">Free</span>
                  <span v-else>GH₵ {{ planPrice(targetPlan) }}<small>/mo</small></span>
                </div>
              </div>
              <ul class="pm-feats">
                <li v-for="f in targetPlan.feats" :key="f.t" :class="['pm-feat', f.dim ? 'dim' : '']">
                  <AppIcon :name="f.dim ? 'x' : 'check'" :size="13" :style="{ color: f.dim ? 'var(--muted-2)' : targetPlan.color }" />{{ f.t }}
                </li>
              </ul>
              <div v-if="modalError" class="bw-modal-err"><AppIcon name="x" :size="13" /> {{ modalError }}</div>
              <div class="between" style="margin-top:22px;gap:10px">
                <button class="btn btn-ghost" @click="closeModal" :disabled="confirming">Cancel</button>
                <button class="btn" :class="isUpgrade ? 'btn-primary' : 'btn-dark'" :disabled="confirming" @click="confirmPlan">
                  <AppIcon v-if="confirming" name="sparkles" :size="15" />
                  <AppIcon v-else-if="isUpgrade" name="zap" :size="15" />
                  <AppIcon v-else name="check" :size="15" />
                  {{ confirming ? 'Processing…' : isUpgrade ? `Upgrade to ${targetPlan.name}` : `Switch to ${targetPlan.name}` }}
                </button>
              </div>
            </template>
          </div>
        </div>
      </template>
    </Teleport>
  </div>
</template>

<style scoped>
.sv-header { text-align: center; margin-bottom: 40px; }
.sv-header-inner { max-width: 580px; margin: 0 auto; }
.sv-current-badge { display: inline-flex; align-items: center; gap: 7px; background: var(--gold-soft); color: #92400e; border: 1px solid #fcd34d; font-size: 13px; font-weight: 500; padding: 7px 16px; border-radius: 30px; margin-bottom: 18px; }
.sv-title { font-size: 32px; font-weight: 900; color: var(--ink); margin: 0 0 10px; letter-spacing: -.025em; }
.sv-sub { font-size: 15px; color: var(--muted); margin: 0 0 24px; line-height: 1.6; }
.sv-toggle { display: inline-flex; padding: 4px; background: var(--surface-3); border: 1px solid var(--border); border-radius: 12px; gap: 3px; }
.sv-toggle-btn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 18px; border-radius: 9px; border: none; background: none; font-weight: 600; font-size: 14px; color: var(--muted); cursor: pointer; transition: all var(--t-fast); }
.sv-toggle-btn.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-sm); }
.sv-save-pill { font-size: 11px; font-weight: 700; background: #dcfce7; color: #15803d; padding: 2px 7px; border-radius: 20px; }
.sv-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 20px; margin-bottom: 40px; align-items: start; }
.sv-card { background: var(--surface); border: 1.5px solid var(--border); border-radius: var(--r-xl); padding: 28px 24px; display: flex; flex-direction: column; position: relative; transition: all var(--t-base); box-shadow: var(--shadow-sm); }
.sv-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); }
.sv-card--popular { border-color: var(--accent); box-shadow: var(--shadow-md), 0 0 0 1px rgba(22,163,74,.15); }
.sv-card--current { border-color: var(--muted-3); }
.sv-popular-label { position: absolute; top: -13px; left: 50%; transform: translateX(-50%); background: var(--accent); color: #fff; font-size: 11.5px; font-weight: 700; padding: 4px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 5px; }
.sv-card-header { margin-bottom: 20px; }
.sv-plan-dot { width: 10px; height: 10px; border-radius: 50%; margin-bottom: 12px; }
.sv-plan-name { font-size: 18px; font-weight: 800; color: var(--ink); margin-bottom: 4px; }
.sv-plan-desc { font-size: 13px; color: var(--muted); line-height: 1.4; }
.sv-price-block { margin-bottom: 20px; }
.sv-price { display: flex; align-items: baseline; gap: 4px; }
.sv-price-currency { font-size: 18px; font-weight: 700; color: var(--muted); margin-top: 4px; }
.sv-price-num { font-family: var(--font-head); font-size: 40px; font-weight: 900; color: var(--ink); letter-spacing: -.03em; line-height: 1; }
.sv-price-period { font-size: 12.5px; color: var(--muted); margin-top: 4px; font-weight: 500; }
.sv-divider { height: 1px; background: var(--border-3); margin-bottom: 20px; }
.sv-features { list-style: none; margin: 0 0 24px; padding: 0; display: flex; flex-direction: column; gap: 11px; flex: 1; }
.sv-feat { display: flex; align-items: flex-start; gap: 10px; font-size: 13.5px; color: var(--ink-2); font-weight: 500; }
.sv-feat--dim { color: var(--muted-2); }
.sv-feat-check { width: 20px; height: 20px; border-radius: 6px; display: grid; place-items: center; flex: 0 0 20px; margin-top: 1px; }
.sv-cta-wrap { margin-top: auto; }
.sv-btn { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; padding: 11px 18px; border-radius: var(--r-sm); font-weight: 700; font-size: 14px; border: 1.5px solid transparent; cursor: pointer; font-family: inherit; transition: all var(--t-fast); }
.sv-btn:disabled { opacity: .6; cursor: not-allowed; }
.sv-btn--primary { background: var(--accent); color: #fff; border-color: var(--accent); box-shadow: 0 4px 14px rgba(22,163,74,.3); }
.sv-btn--ghost { background: transparent; color: var(--ink-2); border-color: var(--border); }
.sv-btn--warn { color: var(--muted); }
.sv-btn--dark { background: var(--navy); color: #fff; border-color: var(--navy); }
.sv-btn--current { background: var(--green-soft); color: var(--green-700); border-color: var(--green-100); }
.sv-savings { display: flex; align-items: center; gap: 5px; margin: 12px 0 0; font-size: 12px; color: var(--muted); justify-content: center; }
.sv-trust { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; border-top: 1px solid var(--border); padding-top: 32px; }
.sv-trust-item { display: flex; align-items: center; gap: 10px; font-size: 13.5px; color: var(--muted); font-weight: 500; }

.pm-modal { max-width: 440px; width: 100%; }
.pm-title { font-size: 18px; font-weight: 800; color: var(--ink); margin: 0; }
.pm-plan-row { display: flex; align-items: center; gap: 14px; padding: 16px; border: 1.5px solid var(--border); border-radius: var(--r-lg); margin-bottom: 18px; }
.pm-plan-dot { width: 12px; height: 12px; border-radius: 50%; flex: 0 0 12px; }
.pm-plan-name { font-size: 15px; font-weight: 800; color: var(--ink); }
.pm-plan-desc { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
.pm-plan-price { font-size: 20px; font-weight: 900; color: var(--ink); font-family: var(--font-head); white-space: nowrap; }
.pm-plan-price small { font-size: 12px; font-weight: 500; color: var(--muted); }
.pm-feats { list-style: none; padding: 0; margin: 0 0 18px; display: flex; flex-direction: column; gap: 9px; }
.pm-feat { display: flex; align-items: center; gap: 9px; font-size: 13.5px; color: var(--ink-2); font-weight: 500; }
.pm-feat.dim { color: var(--muted-2); }
.pm-success { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 24px 12px 8px; gap: 12px; }
.pm-success-icon { width: 64px; height: 64px; border-radius: 50%; background: var(--accent); display: grid; place-items: center; box-shadow: 0 8px 24px rgba(22,163,74,.3); }
.pm-success h3 { font-size: 20px; font-weight: 900; color: var(--ink); margin: 0; }
.pm-success p { font-size: 14px; color: var(--muted); margin: 0; }

.bw-modal-err { display: flex; align-items: center; gap: 7px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 13px; padding: 10px 14px; border-radius: 10px; margin-top: 4px; }

@media (max-width: 1100px) { .sv-grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 700px)  { .sv-grid { grid-template-columns: 1fr; } .sv-trust { grid-template-columns: 1fr 1fr; } }
</style>