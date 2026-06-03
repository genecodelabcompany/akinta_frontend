<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import type { DeliveryJob } from '@/data/logistics'
import { createCurrencyStore, CurrencyKey } from '@/composables/useCurrency'
import { OpenJobDetailKey } from '@/composables/logisticsKeys'
import LogisticsSidebar from '@/components/logistics/LogisticsSidebar.vue'
import LogisticsTopbar from '@/components/logistics/LogisticsTopbar.vue'
import JobDetailDrawer from '@/components/logistics/JobDetailDrawer.vue'

const currencyStore = createCurrencyStore()
provide(CurrencyKey, currencyStore)

const currentJob = ref<DeliveryJob | null>(null)
const navOpen    = ref(false)

provide(OpenJobDetailKey, (j: DeliveryJob) => { currentJob.value = j })

function onScroll() {
  const tb = document.getElementById('logistics-topbar')
  if (tb) tb.classList.toggle('scrolled', window.scrollY > 6)
}
onMounted(() => window.addEventListener('scroll', onScroll, true))
onUnmounted(() => window.removeEventListener('scroll', onScroll, true))
</script>

<template>
  <div class="app" data-sidebar="navy">
    <LogisticsSidebar :open="navOpen" @close="navOpen = false" />
    <div class="main">
      <LogisticsTopbar @menu="navOpen = !navOpen" />
      <div class="content">
        <RouterView />
      </div>
    </div>
    <JobDetailDrawer :job="currentJob" @close="currentJob = null" />
  </div>
</template>
