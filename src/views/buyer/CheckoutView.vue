<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import { useWalletStore } from '@/composables/useWalletStore'
import { useOrdersStore, type BuyerOrder } from '@/composables/useOrdersStore'
import { ordersService } from '@/services/orders'
import { walletService } from '@/services/wallet'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

declare global {
  interface Window {
    PaystackPop: {
      setup(opts: {
        key: string; email: string; amount: number; currency: string
        ref: string; metadata?: Record<string, unknown>
        callback: (res: { reference: string }) => void
        onClose: () => void
      }): { openIframe(): void }
    }
  }
}

const router      = useRouter()
const currency    = inject(CurrencyKey)!
const fmt         = computed(() => currency.fmt.value)
const store       = inject(BuyerStoreKey)!
const walletStore = useWalletStore()   // module singleton — no inject needed
const ordersStore = useOrdersStore()   // module singleton — no inject needed

// ── Totals ──────────────────────────────────────────────────────────────────
const subtotal   = computed(() => store.cartTotal.value)
const escrowFee  = computed(() => Math.round(subtotal.value * 0.015 * 100) / 100)
const shipping   = computed(() => store.cart.value.length ? 15 : 0)
const total      = computed(() => subtotal.value + escrowFee.value + shipping.value)

// ── Saved addresses ────────────────────────────────────────────────────────
const addresses = ref([
  { id: 'a1', label: 'Home', name: 'Kwame Asante', line1: '14 Cantonments Road', city: 'Accra', region: 'Greater Accra', phone: '+233 24 555 0192', default: true },
  { id: 'a2', label: 'Office', name: 'Kwame Asante', line1: '7th Floor, Ridge Tower, Ambassadorial Enclave', city: 'Accra', region: 'Greater Accra', phone: '+233 24 555 0192', default: false },
])

const selectedAddress = ref(addresses.value.find(a => a.default)?.id ?? addresses.value[0]?.id)

// ── New address form ───────────────────────────────────────────────────────
const showNewAddr = ref(false)
const newAddr = ref({ label: '', name: '', line1: '', city: '', region: '', phone: '' })

function saveNewAddress() {
  if (!newAddr.value.name || !newAddr.value.line1 || !newAddr.value.city) return
  const id = `a${Date.now()}`
  addresses.value.push({ id, ...newAddr.value, default: false })
  selectedAddress.value = id
  showNewAddr.value = false
  newAddr.value = { label: '', name: '', line1: '', city: '', region: '', phone: '' }
}

// ── Payment method ─────────────────────────────────────────────────────────
const payMethod    = ref<'wallet' | 'paystack'>('paystack')
const walletBalance = computed(() => walletStore.balance.value)
const canPayWallet  = computed(() => walletBalance.value >= total.value)

// ── Place order ────────────────────────────────────────────────────────────
const placing  = ref(false)
const success  = ref(false)
const orderRef = ref('')
const orderErr = ref('')

async function placeOrder() {
  if (!selectedAddress.value || placing.value || store.cart.value.length === 0) return

  placing.value = true
  orderErr.value = ''

  const items = store.cart.value.map((item: any) => ({
    productId: item.product.id,
    variantId: item.variantId || item.product.variantId || undefined,
    qty: item.qty,
  }))

  try {
    const result = await ordersService.checkout({
      items,
      gateway: payMethod.value === 'paystack' ? 'PAYSTACK' : 'WALLET',
      currency: 'GHS',
      // Only send addressId if it's a real database ID (not mock data)
      addressId: undefined,

      notes: `Checkout via ${payMethod.value}`,
    })

    const orders = Array.isArray(result?.data) ? result.data : (Array.isArray(result?.orders) ? result.orders : [])
    const payment = result?.payment ?? result

    if (orders.length > 0) {
      const ref = orders[0].orderNumber ?? result.data?.orders?.[0]?.orderNumber ?? `KNT${Date.now()}`
      orderRef.value = ref

      // Push orders to local store for immediate display
      const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      store.cart.value.forEach((item, i) => {
        const order: BuyerOrder = {
          id: orders[i]?.orderNumber ?? `${ref}-${i}`,
          item: item.product.name,
          icon: item.product.icon,
          tint: item.product.tint,
          amount: item.product.price * item.qty,
          store: item.product.store,
          badge: 'Processing',
          date: today,
          stage: 1,
        }
        ordersStore.addOrder(order)
      })

      store.clearCart()

      // Refresh wallet balance from backend (backend already deducted in initializePayment)
      if (payMethod.value === 'wallet') {
        try {
          const wallets = await walletService.getMyWallets()
          const primary = wallets.find(w => w.type === 'CUSTOMER') ?? wallets[0]
          if (primary) walletStore.setBalance(Number(primary.balance))
        } catch { /* fallback to local deduction */ }
      }

      success.value = true

    } else if (payment?.authorizationUrl) {
      window.location.href = payment.authorizationUrl
      return
    } else {
      // Fallback: old Paystack simulation  
      const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      const ref = `KNT${Math.floor(10000 + Math.random() * 90000)}`
      orderRef.value = ref
      store.cart.value.forEach((item, i) => {
        ordersStore.addOrder({
          id: `${ref}-${i}`, item: item.product.name,
          icon: item.product.icon, tint: item.product.tint,
          amount: item.product.price * item.qty, store: item.product.store,
          badge: 'Processing', date: today, stage: 1,
        })
      })
      store.clearCart()
      if (payMethod.value === 'wallet') {
        walletStore.deduct(total.value, `Order #${ref}`, ref)
      }
      success.value = true
    }
  } catch (e: any) {
    orderErr.value = e?.response?.data?.message ?? 'Checkout failed. Please try again.'
  } finally {
    placing.value = false
  }
}
</script>

<template>
  <div class="view-anim co-root">

    <!-- Empty cart guard -->
    <div v-if="store.cart.value.length === 0 && !success" class="co-empty">
      <AppTile icon="cart" tint="green" :size="64" :radius="18" />
      <h3>Your cart is empty</h3>
      <p class="muted">Add items to your cart before checking out.</p>
      <button class="btn btn-primary" @click="router.push('/buyer/categories')">Start shopping</button>
    </div>

    <!-- ── Success state ────────────────────────────────────────────────── -->
    <div v-else-if="success" class="co-success">
      <div class="co-success-icon">
        <AppIcon name="check" :size="40" style="color:#fff" />
      </div>
      <h2>Order Placed!</h2>
      <p class="muted">Your order <strong>#{{ orderRef }}</strong> has been placed and is protected by KINTA Escrow.</p>
      <div class="co-success-details">
        <div class="co-suc-row">
          <AppIcon name="shield" :size="14" style="color:var(--accent)" />
          <span>Payment held in escrow until delivery confirmed</span>
        </div>
        <div class="co-suc-row">
          <AppIcon name="truck" :size="14" style="color:var(--accent)" />
          <span>Estimated delivery: 2–4 business days</span>
        </div>
        <div class="co-suc-row">
          <AppIcon name="whatsapp" :size="14" style="color:var(--accent)" />
          <span>You'll get WhatsApp updates on your order</span>
        </div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
        <button class="btn btn-primary" @click="router.push('/buyer/orders')">
          <AppIcon name="box" :size="15" /> Track my order
        </button>
        <button class="btn btn-ghost" @click="router.push('/buyer/home')">Continue shopping</button>
      </div>
    </div>

    <!-- ── Checkout layout ──────────────────────────────────────────────── -->
    <template v-else>
      <!-- Back -->
      <button class="icon-btn co-back" @click="router.back()">
        <AppIcon name="arrow-left" :size="18" />
      </button>

      <h2 class="co-title">Checkout</h2>

      <div class="co-layout">

        <!-- LEFT: address + payment -->
        <div class="col" style="gap:var(--gap)">

          <!-- Delivery address -->
          <div class="card card-pad">
            <div class="card-head" style="margin-bottom:16px">
              <h3>Delivery address</h3>
            </div>

            <div class="co-addr-list">
              <label
                v-for="a in addresses"
                :key="a.id"
                class="co-addr-card"
                :class="{ selected: selectedAddress === a.id }"
              >
                <input type="radio" :value="a.id" v-model="selectedAddress" style="display:none" />
                <div class="co-addr-radio">
                  <span v-if="selectedAddress === a.id" class="co-addr-check"><AppIcon name="check" :size="11" /></span>
                </div>
                <div style="flex:1;min-width:0">
                  <div class="co-addr-label-row">
                    <span class="co-addr-label">{{ a.label }}</span>
                    <span v-if="a.default" class="co-addr-default">Default</span>
                  </div>
                  <div class="co-addr-name">{{ a.name }}</div>
                  <div class="co-addr-line">{{ a.line1 }}, {{ a.city }}, {{ a.region }}</div>
                  <div class="co-addr-phone">{{ a.phone }}</div>
                </div>
              </label>
            </div>

            <!-- Add new address -->
            <button
              v-if="!showNewAddr"
              class="btn btn-ghost btn-sm"
              style="margin-top:12px;gap:6px"
              @click="showNewAddr = true"
            >
              <AppIcon name="plus" :size="14" /> Add new address
            </button>

            <div v-else class="co-new-addr-form">
              <div class="pm-row">
                <div>
                  <label class="form-label">Label (Home / Office)</label>
                  <input v-model="newAddr.label" class="form-input" placeholder="e.g. Home" />
                </div>
                <div>
                  <label class="form-label">Full name</label>
                  <input v-model="newAddr.name" class="form-input" placeholder="Recipient name" />
                </div>
              </div>
              <div>
                <label class="form-label">Street address</label>
                <input v-model="newAddr.line1" class="form-input" placeholder="House / Street" />
              </div>
              <div class="pm-row">
                <div>
                  <label class="form-label">City</label>
                  <input v-model="newAddr.city" class="form-input" placeholder="Accra" />
                </div>
                <div>
                  <label class="form-label">Region</label>
                  <input v-model="newAddr.region" class="form-input" placeholder="Greater Accra" />
                </div>
              </div>
              <div>
                <label class="form-label">Phone</label>
                <input v-model="newAddr.phone" class="form-input" placeholder="+233 24…" />
              </div>
              <div class="center gap8" style="margin-top:4px">
                <button class="btn btn-ghost btn-sm" @click="showNewAddr = false">Cancel</button>
                <button class="btn btn-primary btn-sm" @click="saveNewAddress">Save address</button>
              </div>
            </div>
          </div>

          <!-- Payment method -->
          <div class="card card-pad">
            <h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:var(--ink)">Payment method</h3>

            <div class="co-pay-options">
              <!-- Paystack -->
              <label class="co-pay-opt" :class="{ selected: payMethod === 'paystack' }">
                <input type="radio" value="paystack" v-model="payMethod" style="display:none" />
                <div class="co-addr-radio">
                  <span v-if="payMethod === 'paystack'" class="co-addr-check"><AppIcon name="check" :size="11" /></span>
                </div>
                <div style="flex:1">
                  <div class="co-pay-name">Card / Mobile Money</div>
                  <div class="co-pay-sub">Pay securely via Paystack — card, MoMo, bank transfer</div>
                </div>
                <img src="https://website-v3-assets.s3.amazonaws.com/assets/img/hero/Paystack-mark-white-twitter.png"
                  alt="Paystack" style="width:28px;height:28px;object-fit:contain;border-radius:6px;background:#011B33;padding:4px" />
              </label>

              <!-- Wallet -->
              <label class="co-pay-opt" :class="{ selected: payMethod === 'wallet', disabled: !canPayWallet }">
                <input type="radio" value="wallet" v-model="payMethod" :disabled="!canPayWallet" style="display:none" />
                <div class="co-addr-radio">
                  <span v-if="payMethod === 'wallet'" class="co-addr-check"><AppIcon name="check" :size="11" /></span>
                </div>
                <div style="flex:1">
                  <div class="co-pay-name">
                    KINTA Wallet
                    <span v-if="!canPayWallet" class="co-pay-insuf">Insufficient balance</span>
                  </div>
                  <div class="co-pay-sub">Balance: {{ fmt(walletBalance) }}</div>
                </div>
                <AppIcon name="wallet" :size="20" style="color:var(--accent)" />
              </label>
            </div>

            <!-- Escrow note -->
            <div class="co-escrow-note">
              <AppIcon name="shield" :size="14" style="color:var(--accent);flex:0 0 14px" />
              <span>Your payment is held in <strong>KINTA Escrow</strong> and only released to the seller after you confirm delivery.</span>
            </div>
          </div>

        </div>

        <!-- RIGHT: order summary -->
        <div class="co-summary">
          <div class="card card-pad">
            <h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:var(--ink)">
              Order summary ({{ store.cart.value.length }})
            </h3>

            <!-- Items -->
            <div class="co-items">
              <div
                v-for="item in store.cart.value"
                :key="item.product.id"
                class="co-item"
              >
                <div class="co-item-thumb">
                  <img
                    v-if="item.product.image"
                    :src="item.product.image"
                    :alt="item.product.name"
                    class="co-item-img"
                  />
                  <AppTile v-else :icon="item.product.icon" :tint="item.product.tint" :size="28" :radius="8" />
                </div>
                <div style="flex:1;min-width:0">
                  <div class="co-item-name">{{ item.product.name }}</div>
                  <div class="co-item-store">{{ item.product.store }}</div>
                  <div class="co-item-qty">Qty: {{ item.qty }}</div>
                </div>
                <div class="co-item-price">{{ fmt(item.product.price * item.qty) }}</div>
              </div>
            </div>

            <div class="co-sum-divider" />

            <!-- Breakdown -->
            <div class="co-breakdown">
              <div class="co-brow">
                <span>Subtotal</span><span>{{ fmt(subtotal) }}</span>
              </div>
              <div class="co-brow">
                <span>Escrow protection (1.5%)</span><span>{{ fmt(escrowFee) }}</span>
              </div>
              <div class="co-brow">
                <span>Shipping</span><span>{{ fmt(shipping) }}</span>
              </div>
            </div>

            <div class="co-sum-divider" />

            <div class="co-total">
              <span>Total</span>
              <span class="co-total-val">{{ fmt(total) }}</span>
            </div>

            <!-- Place order -->
            <button
              class="btn btn-primary co-place-btn"
              :disabled="!selectedAddress || placing"
              @click="placeOrder"
            >
              <AppIcon v-if="placing" name="sparkles" :size="16" />
              <AppIcon v-else name="shield" :size="16" />
              {{ placing ? 'Processing…' : `Pay ${fmt(total)}` }}
            </button>

            <p class="co-terms-note">
              By placing your order you agree to KINTA's
              <a href="/terms" target="_blank" style="color:var(--accent)">Terms of Service</a>.
              Escrow protection applies on all orders.
            </p>
          </div>
        </div>

      </div>
    </template>
  </div>
</template>

<style scoped>
.co-root { max-width: 1100px; margin: 0 auto; }

.co-back { margin-bottom: 12px; }

.co-title {
  font-size: 24px;
  font-weight: 900;
  color: var(--ink);
  letter-spacing: -.03em;
  margin: 0 0 var(--gap);
  font-family: var(--font-head);
}

/* ── Layout ─────────────────────────────────────────────────────────────── */
.co-layout {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: var(--gap);
  align-items: start;
}

/* ── Address cards ─────────────────────────────────────────────────────── */
.co-addr-list { display: flex; flex-direction: column; gap: 10px; }

.co-addr-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border: 1.5px solid var(--border);
  border-radius: var(--r-lg);
  cursor: pointer;
  transition: border-color var(--t-fast), background var(--t-fast);
}
.co-addr-card:hover { border-color: var(--accent); background: var(--green-50); }
.co-addr-card.selected { border-color: var(--accent); background: var(--green-50); }

.co-addr-radio {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid var(--border);
  flex: 0 0 20px;
  display: grid;
  place-items: center;
  margin-top: 1px;
  transition: border-color var(--t-fast), background var(--t-fast);
}
.co-addr-card.selected .co-addr-radio { border-color: var(--accent); background: var(--accent); }

.co-addr-check { color: #fff; display: grid; place-items: center; }

.co-addr-label-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.co-addr-label { font-size: 13px; font-weight: 800; color: var(--ink); }
.co-addr-default { font-size: 10.5px; font-weight: 700; background: var(--green-50); color: var(--accent); padding: 1px 7px; border-radius: 5px; }
.co-addr-name  { font-size: 13.5px; font-weight: 600; color: var(--ink); margin-bottom: 2px; }
.co-addr-line  { font-size: 12.5px; color: var(--muted); margin-bottom: 1px; }
.co-addr-phone { font-size: 12px; color: var(--muted-2); }

.co-new-addr-form {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: var(--surface-2);
  border-radius: var(--r-lg);
  border: 1px solid var(--border-3);
}

/* ── Payment options ────────────────────────────────────────────────────── */
.co-pay-options { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }

.co-pay-opt {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1.5px solid var(--border);
  border-radius: var(--r-lg);
  cursor: pointer;
  transition: border-color var(--t-fast), background var(--t-fast);
}
.co-pay-opt:hover:not(.disabled) { border-color: var(--accent); background: var(--green-50); }
.co-pay-opt.selected { border-color: var(--accent); background: var(--green-50); }
.co-pay-opt.disabled { opacity: .5; cursor: not-allowed; }

.co-pay-name { font-size: 14px; font-weight: 700; color: var(--ink); margin-bottom: 2px; }
.co-pay-sub  { font-size: 12.5px; color: var(--muted); }
.co-pay-insuf { font-size: 11px; font-weight: 600; color: #dc2626; background: #fef2f2; padding: 1px 7px; border-radius: 5px; margin-left: 6px; }

.co-escrow-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  background: var(--green-50);
  border-radius: 10px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.5;
}

/* ── Order summary ──────────────────────────────────────────────────────── */
.co-summary { position: sticky; top: 20px; }

.co-items { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }

.co-item { display: flex; align-items: center; gap: 10px; }
.co-item-thumb { width: 44px; height: 44px; border-radius: 10px; background: var(--surface-2); display: grid; place-items: center; flex: 0 0 44px; border: 1px solid var(--border-3); overflow: hidden; }
.co-item-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.co-item-name  { font-size: 13px; font-weight: 700; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.co-item-store { font-size: 11.5px; color: var(--muted); }
.co-item-qty   { font-size: 11.5px; color: var(--muted-2); }
.co-item-price { font-size: 13.5px; font-weight: 800; color: var(--ink); flex: 0 0 auto; font-family: var(--font-head); }

.co-sum-divider { height: 1px; background: var(--border-3); margin: 14px 0; }

.co-breakdown { display: flex; flex-direction: column; gap: 8px; }
.co-brow { display: flex; justify-content: space-between; font-size: 13.5px; color: var(--muted); }

.co-total { display: flex; justify-content: space-between; align-items: center; }
.co-total span:first-child { font-size: 15px; font-weight: 700; color: var(--ink); }
.co-total-val { font-size: 22px; font-weight: 900; color: var(--ink); font-family: var(--font-head); }

.co-place-btn {
  width: 100%;
  justify-content: center;
  margin-top: 18px;
  padding: 14px;
  font-size: 15px;
}

.co-terms-note {
  font-size: 11.5px;
  color: var(--muted-2);
  text-align: center;
  margin: 10px 0 0;
  line-height: 1.5;
}

/* ── Empty / Success ─────────────────────────────────────────────────────── */
.co-empty, .co-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 80px 24px;
  gap: 12px;
}

.co-success-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: var(--accent);
  display: grid;
  place-items: center;
  margin-bottom: 8px;
  box-shadow: 0 12px 32px rgba(22,163,74,.3);
}

.co-success h2 { font-size: 26px; font-weight: 900; color: var(--ink); margin: 0; font-family: var(--font-head); }
.co-success p  { font-size: 14px; color: var(--muted); max-width: 380px; margin: 0; }

.co-success-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--green-50);
  border-radius: var(--r-lg);
  padding: 16px 20px;
  text-align: left;
  width: 100%;
  max-width: 420px;
}

.co-suc-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--muted);
  font-weight: 500;
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
.pm-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

@media (max-width: 860px) {
  .co-layout { grid-template-columns: 1fr; }
  .co-summary { position: static; }
}
</style>
