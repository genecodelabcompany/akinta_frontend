<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import type { Order } from '@/types'
import { createCurrencyStore, CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey, OpenAddMoneyKey } from '@/composables/useLayout'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import OrderDrawer from '@/components/OrderDrawer.vue'
import AddMoneyModal from '@/components/AddMoneyModal.vue'
import { storesService } from '@/services/stores'

const router = useRouter()
const currencyStore = createCurrencyStore()
provide(CurrencyKey, currencyStore)

const currentOrder = ref<Order | null>(null)
const showAddMoney = ref(false)
const navOpen = ref(false)

provide(OpenOrderKey, (o: Order) => { currentOrder.value = o })
provide(OpenAddMoneyKey, () => { showAddMoney.value = true })

function onScroll() {
  const tb = document.getElementById('topbar')
  if (tb) tb.classList.toggle('scrolled', window.scrollY > 6)
}

onMounted(async () => {
  window.addEventListener('scroll', onScroll, true)
  // For existing sellers without the flag, check if they already have a store
  if (!localStorage.getItem('kinta_store_created')) {
    try {
      const store = await storesService.myStore()
      if (store?.id) {
        localStorage.setItem('kinta_store_created', '1')
      } else {
        router.replace('/seller/onboarding')
      }
    } catch {
      router.replace('/seller/onboarding')
    }
  }
})
onUnmounted(() => window.removeEventListener('scroll', onScroll, true))
</script>

<template>
  <div class="app">
    <AppSidebar :open="navOpen" @close="navOpen = false" />
    <div :class="['sidebar-overlay', navOpen ? 'visible' : '']" @click="navOpen = false" />
    <div class="main">
      <AppTopbar @menu="navOpen = !navOpen" />
      <div class="content">
        <RouterView />
      </div>
    </div>
    <OrderDrawer :order="currentOrder" @close="currentOrder = null" />
    <AddMoneyModal :open="showAddMoney" @close="showAddMoney = false" />
  </div>
</template>
