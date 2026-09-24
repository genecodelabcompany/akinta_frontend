<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '@/services/api'
import AppIcon from '@/components/AppIcon.vue'

const route  = useRoute()
const router = useRouter()

type Status = 'loading' | 'topup_ok' | 'order_ok' | 'error'

const status   = ref<Status>('loading')
const errorMsg = ref('')
const orderId  = ref<string | null>(null)

onMounted(async () => {
  const reference = (route.query.reference ?? route.query.trxref) as string | undefined

  if (!reference) {
    errorMsg.value = 'No payment reference found in the URL.'
    status.value = 'error'
    return
  }

  try {
    const { data } = await api.get(`/payments/verify/${reference}`)
    const result = data.data ?? data

    if (result.type === 'topup') {
      status.value = 'topup_ok'
    } else {
      status.value = 'order_ok'
      orderId.value = result.order?.id ?? null
    }
  } catch (e: any) {
    errorMsg.value = e?.response?.data?.message ?? 'Payment verification failed. Please contact support.'
    status.value = 'error'
  }
})

function goToWallet() { router.replace('/buyer/wallet') }
function goToOrders() { router.replace('/buyer/orders') }
function goHome()     { router.replace('/buyer/home') }
</script>

<template>
  <div class="cv-page">
    <div class="cv-card">

      <!-- Loading -->
      <template v-if="status === 'loading'">
        <div class="cv-spinner" />
        <h2 class="cv-title">Verifying your payment…</h2>
        <p class="cv-sub">Please wait while we confirm your transaction with Paystack.</p>
      </template>

      <!-- Wallet top-up success -->
      <template v-else-if="status === 'topup_ok'">
        <div class="cv-icon-wrap cv-green">
          <AppIcon name="check" :size="36" />
        </div>
        <h2 class="cv-title">Top-up Successful!</h2>
        <p class="cv-sub">
          Your KINTA Wallet has been credited. Your new balance is now available.
        </p>
        <div class="cv-actions">
          <button class="btn btn-primary cv-btn" @click="goToWallet">
            <AppIcon name="wallet" :size="16" /> View Wallet
          </button>
          <button class="btn btn-ghost cv-btn" @click="goHome">Go to Home</button>
        </div>
      </template>

      <!-- Order payment success -->
      <template v-else-if="status === 'order_ok'">
        <div class="cv-icon-wrap cv-green">
          <AppIcon name="check" :size="36" />
        </div>
        <h2 class="cv-title">Payment Confirmed!</h2>
        <p class="cv-sub">
          Your order has been paid and placed into escrow. The seller will be notified to begin processing.
        </p>
        <div class="cv-actions">
          <button class="btn btn-primary cv-btn" @click="goToOrders">
            <AppIcon name="box" :size="16" /> Track My Order
          </button>
          <button class="btn btn-ghost cv-btn" @click="goHome">Continue Shopping</button>
        </div>
      </template>

      <!-- Error -->
      <template v-else>
        <div class="cv-icon-wrap cv-red">
          <AppIcon name="x" :size="36" />
        </div>
        <h2 class="cv-title">Verification Failed</h2>
        <p class="cv-sub">{{ errorMsg }}</p>
        <div class="cv-actions">
          <button class="btn btn-primary cv-btn" @click="goToWallet">
            <AppIcon name="wallet" :size="16" /> Go to Wallet
          </button>
          <button class="btn btn-ghost cv-btn" @click="goHome">Go to Home</button>
        </div>
      </template>

      <!-- KINTA branding -->
      <div class="cv-brand">
        <AppIcon name="shield" :size="13" style="color:var(--accent)" />
        Secured by KINTA Escrow &amp; Paystack
      </div>

    </div>
  </div>
</template>

<style scoped>
.cv-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--bg);
  padding: 24px;
}

.cv-card {
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: var(--r-xl);
  padding: 48px 40px;
  max-width: 440px;
  width: 100%;
  text-align: center;
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
}

/* Spinner */
.cv-spinner {
  width: 56px; height: 56px; border-radius: 50%;
  border: 4px solid var(--border);
  border-top-color: var(--accent);
  animation: spin .75s linear infinite;
  margin-bottom: 24px;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* Icon circle */
.cv-icon-wrap {
  width: 72px; height: 72px; border-radius: 50%;
  display: grid; place-items: center;
  color: #fff;
  margin-bottom: 24px;
}
.cv-green { background: linear-gradient(135deg, var(--accent), #16a34a); }
.cv-red   { background: linear-gradient(135deg, #ef4444, #b91c1c); }

.cv-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: -.02em;
  margin: 0 0 12px;
}

.cv-sub {
  font-size: 14px;
  color: var(--muted);
  line-height: 1.65;
  margin: 0 0 28px;
  max-width: 340px;
}

.cv-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-bottom: 28px;
}

.cv-btn {
  width: 100%;
  justify-content: center;
}

.cv-brand {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted-2);
  font-weight: 500;
}
</style>
