<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import type { Order } from '@/types'
import { createCurrencyStore, CurrencyKey } from '@/composables/useCurrency'
import { OpenOrderKey, OpenAddMoneyKey } from '@/composables/useLayout'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import OrderDrawer from '@/components/OrderDrawer.vue'
import AddMoneyModal from '@/components/AddMoneyModal.vue'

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
onMounted(() => window.addEventListener('scroll', onScroll, true))
onUnmounted(() => window.removeEventListener('scroll', onScroll, true))
</script>

<template>
  <div class="app">
    <AppSidebar :open="navOpen" @close="navOpen = false" />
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
