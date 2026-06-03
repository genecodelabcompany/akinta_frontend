<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { RouterView, RouterLink } from 'vue-router'
import type { BuyerProduct } from '@/data/buyer'
import { createCurrencyStore, CurrencyKey } from '@/composables/useCurrency'
import { useBuyerStore } from '@/composables/useBuyer'
import { BuyerStoreKey, OpenBuyerProductKey, OpenBuyerCartKey, OpenBuyerAddMoneyKey } from '@/composables/buyerKeys'
import BuyerSidebar from '@/components/buyer/BuyerSidebar.vue'
import BuyerTopbar from '@/components/buyer/BuyerTopbar.vue'
import ProductDrawer from '@/components/buyer/ProductDrawer.vue'
import CartDrawer from '@/components/buyer/CartDrawer.vue'
import AddMoneyModal from '@/components/AddMoneyModal.vue'
import AppIcon from '@/components/AppIcon.vue'

const currencyStore = createCurrencyStore()
provide(CurrencyKey, currencyStore)

const buyerStore = useBuyerStore()
provide(BuyerStoreKey, buyerStore)

const currentProduct = ref<BuyerProduct | null>(null)
const cartOpen       = ref(false)
const addMoneyOpen   = ref(false)
const navOpen        = ref(false)

provide(OpenBuyerProductKey, (p: BuyerProduct) => { currentProduct.value = p })
provide(OpenBuyerCartKey,    () => { cartOpen.value = true })
provide(OpenBuyerAddMoneyKey, () => { addMoneyOpen.value = true })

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
  </div>
</template>
