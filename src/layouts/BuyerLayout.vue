<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted, computed } from 'vue'
import { RouterView, RouterLink } from 'vue-router'
import type { BuyerProduct } from '@/data/buyer'
import { createCurrencyStore, CurrencyKey } from '@/composables/useCurrency'
import { useBuyerStore } from '@/composables/useBuyer'
import { BuyerStoreKey, OpenBuyerProductKey, OpenBuyerCartKey, OpenBuyerAddMoneyKey, WalletStoreKey, OrdersStoreKey } from '@/composables/buyerKeys'
import { useWalletStore } from '@/composables/useWalletStore'
import { useOrdersStore } from '@/composables/useOrdersStore'
import { walletService } from '@/services/wallet'
import BuyerSidebar from '@/components/buyer/BuyerSidebar.vue'
import BuyerTopbar from '@/components/buyer/BuyerTopbar.vue'
import ProductDrawer from '@/components/buyer/ProductDrawer.vue'
import CartDrawer from '@/components/buyer/CartDrawer.vue'
import AddMoneyModal from '@/components/AddMoneyModal.vue'
import AppIcon from '@/components/AppIcon.vue'

const currencyStore = createCurrencyStore()
provide(CurrencyKey, currencyStore)

const buyerStore = useBuyerStore()

// ── Add-to-cart toast ─────────────────────────────────────────────────────
const toast = ref<{ visible: boolean; name: string; _t?: ReturnType<typeof setTimeout> }>({ visible: false, name: '' })

const wrappedStore: typeof buyerStore = {
  ...buyerStore,
  addToCart(product, qty = 1) {
    buyerStore.addToCart(product, qty)
    clearTimeout(toast.value._t)
    toast.value.name    = product.name
    toast.value.visible = true
    toast.value._t = setTimeout(() => { toast.value.visible = false }, 2600)
  },
}

provide(BuyerStoreKey, wrappedStore)

const currentProduct = ref<BuyerProduct | null>(null)
const cartOpen       = ref(false)
const addMoneyOpen   = ref(false)
const navOpen        = ref(false)

provide(OpenBuyerProductKey, (p: BuyerProduct) => { currentProduct.value = p })
provide(OpenBuyerCartKey,    () => { cartOpen.value = true })
provide(OpenBuyerAddMoneyKey, () => { addMoneyOpen.value = true })

const walletStore = useWalletStore()
provide(WalletStoreKey, walletStore)

const ordersStore = useOrdersStore()
provide(OrdersStoreKey, ordersStore)

// Bootstrap wallet balance from API on layout mount
onMounted(async () => {
  try {
    const wallets = await walletService.getMyWallets()
    const primary = wallets.find(w => w.type === 'CUSTOMER') ?? wallets[0]
    if (primary) walletStore.setBalance(Number(primary.balance))
  } catch {
    // offline / unauthed — leave at 0
  }
})

const bottomNav = [
  { path: '/buyer/home',       icon: 'home',   label: 'Home'       },
  { path: '/buyer/categories', icon: 'grid',   label: 'Categories' },
  { path: '/buyer/stores',     icon: 'bag',    label: 'Stores'     },
  { path: '/buyer/orders',     icon: 'box',    label: 'Orders'     },
  { path: '/buyer/wallet',     icon: 'wallet', label: 'Wallet'     },
]

function onScroll() {
  const tb = document.getElementById('buyer-topbar')
  if (tb) tb.classList.toggle('scrolled', window.scrollY > 6)
}
onMounted(() => window.addEventListener('scroll', onScroll, true))
onUnmounted(() => window.removeEventListener('scroll', onScroll, true))
</script>

<template>
  <div class="app">
    <BuyerSidebar :open="navOpen" @close="navOpen = false" />
    <div class="main">
      <BuyerTopbar @menu="navOpen = !navOpen" />
      <div class="content">
        <RouterView />
      </div>

      <nav class="bottom-nav">
        <RouterLink
          v-for="n in bottomNav"
          :key="n.path"
          v-slot="{ isActive, navigate }"
          :to="n.path"
          custom
        >
          <button :class="isActive ? 'on' : ''" @click="navigate">
            <AppIcon :name="n.icon" :size="21" />
            {{ n.label }}
          </button>
        </RouterLink>
      </nav>
    </div>

    <ProductDrawer :product="currentProduct" @close="currentProduct = null" />
    <CartDrawer :open="cartOpen" @close="cartOpen = false" />
    <AddMoneyModal :open="addMoneyOpen" @close="addMoneyOpen = false" />

    <!-- Add-to-cart toast -->
    <Teleport to="body">
      <Transition name="cart-toast">
        <div v-if="toast.visible" class="cart-toast">
          <div class="cart-toast-icon">
            <AppIcon name="check" :size="14" style="color:#fff" />
          </div>
          <div class="cart-toast-text">
            <span class="cart-toast-title">Added to cart</span>
            <span class="cart-toast-name">{{ toast.name }}</span>
          </div>
          <button class="cart-toast-view" @click="toast.visible = false; cartOpen = true">
            View cart →
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.cart-toast {
  position: fixed;
  bottom: 84px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  background: #0f172a;
  color: #fff;
  padding: 12px 16px;
  border-radius: 14px;
  box-shadow: 0 8px 32px rgba(0,0,0,.28);
  z-index: 9999;
  min-width: 260px;
  max-width: 340px;
  white-space: nowrap;
}
.cart-toast-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #16a34a;
  display: grid;
  place-items: center;
  flex: 0 0 24px;
}
.cart-toast-text {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.cart-toast-title {
  font-size: 12px;
  font-weight: 600;
  color: rgba(255,255,255,.6);
  line-height: 1;
  margin-bottom: 2px;
}
.cart-toast-name {
  font-size: 13.5px;
  font-weight: 700;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cart-toast-view {
  background: rgba(255,255,255,.12);
  border: none;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 7px;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: background .15s;
  flex: 0 0 auto;
}
.cart-toast-view:hover { background: rgba(255,255,255,.2); }

.cart-toast-enter-active { transition: opacity .22s, transform .22s; }
.cart-toast-leave-active { transition: opacity .2s, transform .2s; }
.cart-toast-enter-from   { opacity: 0; transform: translateX(-50%) translateY(12px) scale(.95); }
.cart-toast-leave-to     { opacity: 0; transform: translateX(-50%) translateY(8px) scale(.97); }
</style>
