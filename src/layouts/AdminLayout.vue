<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import type { Order } from '@/types'
import { createCurrencyStore, CurrencyKey } from '@/composables/useCurrency'
import { OpenAdminOrderKey } from '@/composables/adminKeys'
import AdminSidebar from '@/components/admin/AdminSidebar.vue'
import AdminTopbar from '@/components/admin/AdminTopbar.vue'
import AdminOrderDrawer from '@/components/admin/AdminOrderDrawer.vue'

const currencyStore = createCurrencyStore()
provide(CurrencyKey, currencyStore)

const currentOrder = ref<Order | null>(null)
const navOpen      = ref(false)

provide(OpenAdminOrderKey, (o: Order) => { currentOrder.value = o })

function onScroll() {
  const tb = document.getElementById('admin-topbar')
  if (tb) tb.classList.toggle('scrolled', window.scrollY > 6)
}
onMounted(() => window.addEventListener('scroll', onScroll, true))
onUnmounted(() => window.removeEventListener('scroll', onScroll, true))
</script>

<template>
  <div class="app" data-sidebar="navy">
    <AdminSidebar :open="navOpen" @close="navOpen = false" />
    <div class="main">
      <AdminTopbar @menu="navOpen = !navOpen" />
      <div class="content">
        <RouterView />
      </div>
    </div>
    <AdminOrderDrawer :order="currentOrder" @close="currentOrder = null" />
  </div>
</template>
