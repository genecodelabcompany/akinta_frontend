<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import type { BuyerProduct } from '@/data/buyer'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import { productsService } from '@/services/products'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppTile from '@/components/AppTile.vue'
import { useRouter } from 'vue-router'

const store = inject(BuyerStoreKey)!
const router = useRouter()
const allProducts = ref<BuyerProduct[]>([])

const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

const items = computed(() => allProducts.value.filter((p) => store.wishlist.value.includes(p.id)))

onMounted(async () => {
  try {
    const res = await productsService.list({ limit: 60 })
    const list = Array.isArray(res) ? res : (res as any)?.items || []
    allProducts.value = list.map((p: any): BuyerProduct => {
      const price = Number(p.basePrice)
      const was = p.comparePrice ? Number(p.comparePrice) : undefined
      return { id: p.id, name: p.name, store: p.store?.name || 'Store', price, was, off: was && was > price ? Math.round((1 - price / was) * 100) : undefined, icon: 'pkg', tint: tintFor(p.id), rating: Number(p.rating) || 0, sold: String(p.totalSold || 0) }
    })
  } catch { allProducts.value = [] }
})
</script>

<template>
  <div class="view-anim">
    <div v-if="!items.length" class="card card-pad" style="display:grid;place-items:center;padding:70px;text-align:center">
      <AppTile icon="heart" tint="rose" :size="64" :radius="18" />
      <h3 style="margin-top:18px;font-size:19px">Your wishlist is empty</h3>
      <p class="muted" style="max-width:360px;margin-top:8px;line-height:1.6">
        Tap the heart on any product to save it here for later.
      </p>
      <button class="btn btn-primary" style="margin-top:20px" @click="router.push('/buyer/categories')">
        Start shopping
      </button>
    </div>

    <template v-else>
      <p class="muted" style="margin:0 0 18px;font-weight:500;font-size:13.5px">
        {{ items.length }} saved item{{ items.length > 1 ? 's' : '' }}
      </p>
      <div class="grid" style="grid-template-columns:repeat(4,1fr)">
        <ProductCard v-for="p in items" :key="p.id" :product="p" />
      </div>
    </template>
  </div>
</template>
