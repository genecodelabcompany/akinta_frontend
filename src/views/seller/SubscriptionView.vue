<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { subscriptionsService } from '@/services/subscriptions'
import { walletService } from '@/services/wallet'
import { useStore } from '@/composables/useStore'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'

const { loadStore } = useStore()

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const yearly = ref(false)

const META: Record<string, { color: string; desc: string; popular?: boolean }> = {
  FREE: { color: '#64748B', desc: 'Perfect for testing the waters' },
  STARTER: { color: '#3B82F6', desc: 'Great for new entrepreneurs' },
  PRO: { color: '#16A34A', desc: 'For serious sellers scaling up', popular: true },
  ENTERPRISE: { color: '#F59E0B', desc: 'For high-volume businesses' },
}

const rawPlans = ref<any[]>([])
const currentPlanEnum = ref<string | null>(null)
const subscribing = ref<string | null>(null)
const storeId = ref<string | null>(null)
const walletBalance = ref(0)
const payMethod = ref<'paystack' | 'wallet'>('paystack')

const plans = computed(() =>
  rawPlans.value.map((p) => ({
    id: p.id,
    enum: p.name,
    name: p.displayName || p.name,
    price: Number(p.price),
    desc: META[p.name]?.desc || '',
    color: META[p.name]?.color || '#64748B',
    bg: 'var(--surface)',
    popular: META[p.name]?.popular || false,
    feats: (Array.isArray(p.features) ? p.features : []).map((t: string) => ({ t })),
  })),
)
const currentPlan = computed(() => plans.value.find((p) => p.enum === currentPlanEnum.value)?.name || null)

async function load() {
  try {
    rawPlans.value = (await subscriptionsService.plans()) || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  }
  const s = await loadStore()
  storeId.value = s?.id || null
  if (storeId.value) {
    try {
      const sub = await subscriptionsService.mySubscription(storeId.value)
      currentPlanEnum.value = sub?.plan?.name || null
    } catch {
      currentPlanEnum.value = null
    }
  }
  try {
    const wallets = (await walletService.getMyWallets()) || []
    const seller = wallets.find((w: any) => w.type === 'SELLER')
    walletBalance.value = Number(seller?.balance || 0)
  } catch { walletBalance.value = 0 }
}
onMounted(load)

const pending = ref<any | null>(null)
const canPayWallet = computed(() => pending.value && walletBalance.value >= pending.value.price)
function askSwitch(p: any) {
  if (!storeId.value) return toast.error('Create your store first (Products → Create store)')
  payMethod.value = walletBalance.value >= p.price ? 'wallet' : 'paystack'
  pending.value = p
}

async function confirmSwitch() {
  const p = pending.value
  if (!p || !storeId.value) return
  if (p.price > 0 && payMethod.value === 'wallet' && walletBalance.value < p.price) {
    return toast.error('Insufficient wallet balance — pay by card instead')
  }
  subscribing.value = p.enum
  try {
    await subscriptionsService.subscribe(storeId.value, p.id, p.price === 0 ? undefined : payMethod.value)
    toast.success(p.price === 0 ? 'Switched to Free plan' : `Subscribed to ${p.name} (${payMethod.value === 'wallet' ? 'paid from wallet' : 'card'})`)
    pending.value = null
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    subscribing.value = null
  }
}
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="sv-header">
      <div class="sv-header-inner">
        <div class="sv-current-badge">
          <AppIcon name="crown" :size="14" style="color:#F59E0B" />
          <template v-if="currentPlan">Currently on <strong>{{ currentPlan }} plan</strong></template>
          <template v-else>Choose a plan to unlock more</template>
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

    <!-- Pricing grid -->
    <div class="sv-grid">
      <div
        v-for="p in plans"
        :key="p.name"
        :class="['sv-card', p.popular ? 'sv-card--popular' : '', p.name === currentPlan ? 'sv-card--current' : '']"
      >
        <!-- Popular label -->
        <div v-if="p.popular" class="sv-popular-label">
          <AppIcon name="zap" :size="12" />
          Most popular
        </div>

        <!-- Plan header -->
        <div class="sv-card-header">
          <div class="sv-plan-dot" :style="{ background: p.color }" />
          <div class="sv-plan-name">{{ p.name }}</div>
          <div class="sv-plan-desc">{{ p.desc }}</div>
        </div>

        <!-- Price -->
        <div class="sv-price-block">
          <div class="sv-price">
            <span v-if="p.price !== 0" class="sv-price-currency">GH₵</span>
            <span class="sv-price-num">{{ p.price === 0 ? 'Free' : (yearly ? Math.round(p.price * 0.8) : p.price) }}</span>
          </div>
          <div v-if="p.price !== 0" class="sv-price-period">
            / month {{ yearly ? '(billed annually)' : '' }}
          </div>
          <div v-else class="sv-price-period">forever</div>
        </div>

        <!-- Divider -->
        <div class="sv-divider" />

        <!-- Features -->
        <ul class="sv-features">
          <li
            v-for="f in p.feats"
            :key="f.t"
            :class="['sv-feat', f.dim ? 'sv-feat--dim' : '']"
          >
            <div
              class="sv-feat-check"
              :style="{ background: f.dim ? 'var(--surface-3)' : `${p.color}18`, color: f.dim ? 'var(--muted-2)' : p.color }"
            >
              <AppIcon :name="f.dim ? 'x' : 'check'" :size="11" />
            </div>
            {{ f.t }}
          </li>
        </ul>

        <!-- CTA -->
        <div class="sv-cta-wrap">
          <button
            v-if="p.name === currentPlan"
            class="sv-btn sv-btn--current"
            disabled
          >
            <AppIcon name="check" :size="15" /> Current plan
          </button>
          <button
            v-else-if="p.popular"
            class="sv-btn sv-btn--primary"
            :disabled="subscribing === p.enum"
            @click="askSwitch(p)"
          >
            {{ subscribing === p.enum ? 'Subscribing…' : `Upgrade to ${p.name} →` }}
          </button>
          <button
            v-else
            class="sv-btn sv-btn--ghost"
            :disabled="subscribing === p.enum"
            @click="askSwitch(p)"
          >
            {{ subscribing === p.enum ? 'Subscribing…' : p.price === 0 ? 'Switch to Free' : `Switch to ${p.name}` }}
          </button>
        </div>

        <!-- Annual savings pill -->
        <p v-if="p.price !== 0 && yearly" class="sv-savings">
          <AppIcon name="zap" :size="12" style="color:#F59E0B" />
          Save {{ fmt(p.price * 0.2 * 12, { decimals: 0 }) }}/year with annual billing
        </p>
      </div>
    </div>

    <!-- FAQ / Trust bar -->
    <div class="sv-trust">
      <div class="sv-trust-item">
        <AppIcon name="shield" :size="18" style="color:var(--accent)" />
        <span>Cancel anytime, no questions asked</span>
      </div>
      <div class="sv-trust-item">
        <AppIcon name="zap" :size="18" style="color:#F59E0B" />
        <span>Upgrade or downgrade instantly</span>
      </div>
      <div class="sv-trust-item">
        <AppIcon name="users" :size="18" style="color:#3B82F6" />
        <span>Trusted by sellers across Africa</span>
      </div>
      <div class="sv-trust-item">
        <AppIcon name="check" :size="18" style="color:#8B5CF6" />
        <span>30-day money back guarantee</span>
      </div>
    </div>

    <!-- Confirm switch modal -->
    <Teleport to="body">
    <div v-if="pending" class="sv-overlay" @click.self="pending = null">
      <div class="sv-modal">
        <h3 style="margin:0 0 6px">{{ pending.price === 0 ? 'Switch to Free plan?' : `Subscribe to ${pending.name}?` }}</h3>
        <p class="muted" style="margin:0 0 16px;font-size:13.5px;line-height:1.6">
          <template v-if="pending.price === 0">You'll move to the Free plan and lose paid features at the end of your period.</template>
          <template v-else>You'll be billed <strong>{{ fmt(pending.price) }}/month</strong> for the <strong>{{ pending.name }}</strong> plan. You can change or cancel anytime.</template>
        </p>

        <!-- payment method (paid plans only) -->
        <div v-if="pending.price > 0" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">
          <button class="pay-opt" :class="{ on: payMethod === 'paystack' }" @click="payMethod = 'paystack'">
            <AppIcon name="receipt" :size="17" />
            <div style="flex:1;text-align:left"><div class="cell-strong" style="font-size:13.5px">Pay by card</div><div class="cell-mut">Visa / Mastercard via Paystack</div></div>
            <AppIcon v-if="payMethod === 'paystack'" name="check" :size="16" style="color:var(--accent)" />
          </button>
          <button class="pay-opt" :class="{ on: payMethod === 'wallet' }" :disabled="!canPayWallet" @click="canPayWallet && (payMethod = 'wallet')">
            <AppIcon name="wallet" :size="17" />
            <div style="flex:1;text-align:left"><div class="cell-strong" style="font-size:13.5px">Pay from wallet</div><div class="cell-mut">Balance: {{ fmt(walletBalance) }}{{ canPayWallet ? '' : ' · too low' }}</div></div>
            <AppIcon v-if="payMethod === 'wallet'" name="check" :size="16" style="color:var(--accent)" />
          </button>
        </div>

        <div class="center" style="gap:10px;justify-content:flex-end">
          <button class="btn btn-ghost" @click="pending = null">Cancel</button>
          <button class="btn btn-primary" :disabled="!!subscribing" @click="confirmSwitch">
            {{ subscribing ? 'Processing…' : (pending.price === 0 ? 'Confirm' : `Pay ${fmt(pending.price)}`) }}
          </button>
        </div>
      </div>
    </div>
    </Teleport>

  </div>
</template>

<style scoped>
.sv-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.sv-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 420px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.pay-opt { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); cursor: pointer; width: 100%; }
.pay-opt.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
.pay-opt:disabled { opacity: .5; cursor: not-allowed; }
/* Header */
.sv-header { text-align: center; margin-bottom: 40px; }
.sv-header-inner { max-width: 580px; margin: 0 auto; }
.sv-current-badge {
  display: inline-flex; align-items: center; gap: 7px;
  background: var(--gold-soft); color: #92400e; border: 1px solid #fcd34d;
  font-size: 13px; font-weight: 500; padding: 7px 16px; border-radius: 30px; margin-bottom: 18px;
}
.sv-title { font-size: 32px; font-weight: 900; color: var(--ink); margin: 0 0 10px; letter-spacing: -.025em; }
.sv-sub { font-size: 15px; color: var(--muted); margin: 0 0 24px; line-height: 1.6; }

.sv-toggle {
  display: inline-flex; padding: 4px; background: var(--surface-3);
  border: 1px solid var(--border); border-radius: 12px; gap: 3px;
}
.sv-toggle-btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 8px 18px; border-radius: 9px; border: none; background: none;
  font-weight: 600; font-size: 14px; color: var(--muted); cursor: pointer;
  transition: all var(--t-fast);
}
.sv-toggle-btn.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-sm); }
.sv-save-pill {
  font-size: 11px; font-weight: 700; background: #dcfce7; color: #15803d;
  padding: 2px 7px; border-radius: 20px;
}

/* Grid */
.sv-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 20px; margin-bottom: 40px; align-items: start; }

/* Card */
.sv-card {
  background: var(--surface); border: 1.5px solid var(--border); border-radius: var(--r-xl);
  padding: 28px 24px; display: flex; flex-direction: column; position: relative;
  transition: all var(--t-base); box-shadow: var(--shadow-sm);
}
.sv-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); }
.sv-card--popular {
  border-color: var(--accent); box-shadow: var(--shadow-md), 0 0 0 1px rgba(22,163,74,.15);
}
.sv-card--popular:hover { box-shadow: var(--shadow-lg), 0 0 0 1px rgba(22,163,74,.2); }
.sv-card--current { border-color: var(--muted-3); }

.sv-popular-label {
  position: absolute; top: -13px; left: 50%; transform: translateX(-50%);
  background: var(--accent); color: #fff; font-size: 11.5px; font-weight: 700;
  padding: 4px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 5px;
  white-space: nowrap;
}

/* Card header */
.sv-card-header { margin-bottom: 20px; }
.sv-plan-dot { width: 10px; height: 10px; border-radius: 50%; margin-bottom: 12px; }
.sv-plan-name { font-size: 18px; font-weight: 800; color: var(--ink); margin-bottom: 4px; }
.sv-plan-desc { font-size: 13px; color: var(--muted); line-height: 1.4; }

/* Price */
.sv-price-block { margin-bottom: 20px; }
.sv-price { display: flex; align-items: baseline; gap: 4px; }
.sv-price-currency { font-size: 18px; font-weight: 700; color: var(--muted); margin-top: 4px; }
.sv-price-num { font-family: var(--font-head); font-size: 40px; font-weight: 900; color: var(--ink); letter-spacing: -.03em; line-height: 1; }
.sv-price-period { font-size: 12.5px; color: var(--muted); margin-top: 4px; font-weight: 500; }

.sv-divider { height: 1px; background: var(--border-3); margin-bottom: 20px; }

/* Features */
.sv-features { list-style: none; margin: 0 0 24px; padding: 0; display: flex; flex-direction: column; gap: 11px; flex: 1; }
.sv-feat { display: flex; align-items: flex-start; gap: 10px; font-size: 13.5px; color: var(--ink-2); font-weight: 500; }
.sv-feat--dim { color: var(--muted-2); }
.sv-feat-check {
  width: 20px; height: 20px; border-radius: 6px; display: grid; place-items: center;
  flex: 0 0 20px; margin-top: 1px;
}

/* CTAs */
.sv-cta-wrap { margin-top: auto; }
.sv-btn {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; padding: 11px 18px; border-radius: var(--r-sm);
  font-weight: 700; font-size: 14px; border: 1.5px solid transparent;
  cursor: pointer; font-family: inherit; transition: all var(--t-fast);
}
.sv-btn:disabled { opacity: .6; cursor: not-allowed; }
.sv-btn--primary { background: var(--accent); color: #fff; border-color: var(--accent); box-shadow: 0 4px 14px rgba(22,163,74,.3); }
.sv-btn--primary:hover { background: var(--accent-600); transform: translateY(-1px); }
.sv-btn--ghost { background: transparent; color: var(--ink-2); border-color: var(--border); }
.sv-btn--ghost:hover { border-color: var(--muted-3); background: var(--surface-2); }
.sv-btn--dark { background: var(--navy); color: #fff; }
.sv-btn--dark:hover { background: var(--navy-2); }
.sv-btn--current { background: var(--green-soft); color: var(--green-700); border-color: var(--green-100); }

.sv-savings {
  display: flex; align-items: center; gap: 5px;
  margin: 12px 0 0; font-size: 12px; color: var(--muted); justify-content: center;
}

/* Trust bar */
.sv-trust {
  display: grid; grid-template-columns: repeat(4,1fr); gap: 16px;
  border-top: 1px solid var(--border); padding-top: 32px;
}
.sv-trust-item {
  display: flex; align-items: center; gap: 10px;
  font-size: 13.5px; color: var(--muted); font-weight: 500;
}

@media (max-width: 1100px) { .sv-grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 700px)  { .sv-grid { grid-template-columns: 1fr; } .sv-trust { grid-template-columns: 1fr 1fr; } }
</style>
