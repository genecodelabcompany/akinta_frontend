<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import { ordersService } from '@/services/orders'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const router = useRouter()

function goCheckout() {
  emit('close')
  router.push('/buyer/checkout')
}

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const store = inject(BuyerStoreKey)!

const escrowFee = computed(() => Math.round(store.cartTotal.value * 0.015))
const shipping = computed(() => (store.cart.value.length ? 15 : 0))
const total = computed(() => store.cartTotal.value + escrowFee.value + shipping.value)

const placing = ref(false)

async function checkout(gateway: 'PAYSTACK' | 'WALLET') {
  if (!store.cart.value.length) return
  placing.value = true
  try {
    const items = store.cart.value.map((c) => ({ productId: c.product.id, qty: c.qty }))
    const res = await ordersService.checkout(items, { gateway, currency: 'GHS' })
    // Clear cart on successful order creation
    store.cart.value.splice(0)
    emit('close')

    if (res?.payment?.authorizationUrl) {
      // Redirect to Paystack hosted checkout
      window.location.href = res.payment.authorizationUrl
      return
    }
    if (gateway === 'WALLET') {
      toast.success('Paid from wallet — order confirmed')
    } else {
      toast.success('Order placed')
    }
    router.push('/buyer/orders')
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    placing.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div :class="['drawer-scrim', open ? 'open' : '']" @click="$emit('close')" />
    <div :class="['drawer', open ? 'open' : '']" style="width:460px">
      <div class="drawer-head">
        <h3 style="font-size:18px">Your Cart ({{ store.cart.value.length }})</h3>
        <button class="icon-btn" @click="$emit('close')"><AppIcon name="x" /></button>
      </div>

      <!-- Empty state -->
      <div v-if="store.cart.value.length === 0" class="drawer-body" style="display:grid;place-items:center;padding:50px;text-align:center">
        <AppTile icon="cart" tint="green" :size="56" :radius="16" />
        <div style="font-weight:700;margin-top:14px">Your cart is empty</div>
        <p class="muted" style="font-size:13px;margin-top:6px">Browse products and add items to get started.</p>
      </div>

      <!-- Cart items -->
      <div v-else class="drawer-body">
        <div
          v-for="item in store.cart.value"
          :key="item.product.id"
          class="center"
          style="gap:12px;padding:12px 0;border-bottom:1px solid var(--border-2)"
        >
          <div class="ph-stripe" style="width:56px;height:56px;border-radius:12px;flex:0 0 56px;overflow:hidden">
            <img
              v-if="item.product.image"
              :src="item.product.image"
              :alt="item.product.name"
              style="width:100%;height:100%;object-fit:cover;display:block"
            />
            <div v-else style="width:100%;height:100%;display:grid;place-items:center">
              <AppTile :icon="item.product.icon" :tint="item.product.tint" :size="30" />
            </div>
          </div>
          <div style="flex:1;min-width:0">
            <div class="cell-strong" style="font-size:13.8px">{{ item.product.name }}</div>
            <div class="muted" style="font-size:12px">{{ item.product.store }}</div>
            <div class="price-now" style="font-size:14px;margin-top:3px">GH₵ {{ item.product.price }}</div>
          </div>
          <div class="col" style="align-items:flex-end;gap:8px">
            <button
              style="width:28px;height:28px;border:none;background:none;cursor:pointer;color:var(--muted)"
              @click="store.removeItem(item.product.id)"
            >
              <AppIcon name="trash" :size="15" />
            </button>
            <div class="center" style="border:1px solid var(--border);border-radius:8px;overflow:hidden">
              <button style="width:28px;height:28px;border:none;background:var(--surface-2);cursor:pointer" @click="store.changeQty(item.product.id,-1)">−</button>
              <span style="width:30px;text-align:center;font-weight:700;font-size:13px">{{ item.qty }}</span>
              <button style="width:28px;height:28px;border:none;background:var(--surface-2);cursor:pointer" @click="store.changeQty(item.product.id,1)">+</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Summary & checkout -->
      <div v-if="store.cart.value.length > 0" style="padding:18px;border-top:1px solid var(--border);background:var(--surface)">
        <div v-for="[label, val] in [['Subtotal', store.cartTotal.value], ['Escrow protection', escrowFee], ['Shipping', shipping]]" :key="label as string"
             class="between" style="margin-bottom:7px">
          <span class="muted" style="font-size:13.5px">{{ label }}</span>
          <span style="font-weight:600;font-size:13.5px">{{ fmt(val as number) }}</span>
        </div>
        <div class="between" style="margin:10px 0 14px;padding-top:12px;border-top:1px solid var(--border)">
          <span style="font-weight:700">Total</span>
          <span style="font-weight:800;font-family:var(--font-head);font-size:18px">{{ fmt(total) }}</span>
        </div>
        <button class="btn btn-primary" style="width:100%;justify-content:center" @click="goCheckout">
          <AppIcon name="shield" /> Checkout securely
        </button>
        <button class="btn btn-ghost btn-sm" style="width:100%;justify-content:center;margin-top:8px" :disabled="placing" @click="checkout('WALLET')">
          <AppIcon name="wallet" :size="14" /> Pay with wallet
        </button>
      </div>
    </div>
  </Teleport>
</template>
