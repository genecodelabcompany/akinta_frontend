<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import { publicService, type MappedProduct } from '@/services/public'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useRouter } from 'vue-router'

const store  = inject(BuyerStoreKey)!
const router = useRouter()

const allProducts = ref<MappedProduct[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const products = await publicService.getProducts({ limit: 100 })
    allProducts.value = products
  } catch { /* leave empty */ }
  loading.value = false
})

const items = computed(() => allProducts.value.filter(p => store.wishlist.value.includes(p.id)))
</script>

<template>
  <div class="view-anim">
    <!-- Loading -->
    <div v-if="loading" class="empty" style="padding:80px 0">
      <div class="empty-icon"><AppIcon name="sparkles" :size="28" /></div>
      <p>Loading wishlist...</p>
    </div>

    <!-- Empty -->
    <div v-else-if="!items.length" class="card card-pad" style="display:grid;place-items:center;padding:70px;text-align:center">
      <AppTile icon="heart" tint="rose" :size="64" :radius="18" />
      <h3 style="margin-top:18px;font-size:19px">Your wishlist is empty</h3>
      <p class="muted" style="max-width:360px;margin-top:8px;line-height:1.6">
        Tap the heart on any product to save it here for later.
      </p>
      <button class="btn btn-primary" style="margin-top:20px" @click="router.push('/buyer/categories')">
        Browse products
      </button>
    </div>

    <template v-else>
      <p class="muted" style="margin:0 0 18px;font-weight:500;font-size:13.5px">
        {{ items.length }} saved item{{ items.length > 1 ? 's' : '' }}
      </p>
      <div class="grid" style="grid-template-columns:repeat(4,1fr)">
        <ProductCard v-for="p in items" :key="p.id" :product="p as any" />
      </div>
    </template>
  </div>
</template>