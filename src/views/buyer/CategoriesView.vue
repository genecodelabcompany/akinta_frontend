<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { productsService } from '@/services/products'
import type { BuyerProduct } from '@/data/buyer'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const activeCategory = ref('All')
const search = ref('')
const rawCats = ref<any[]>([])
const rawProducts = ref<any[]>([])

const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

function mapProduct(p: any): BuyerProduct & { categoryId?: string } {
  const price = Number(p.basePrice)
  const was = p.comparePrice ? Number(p.comparePrice) : undefined
  return {
    id: p.id, name: p.name, store: p.store?.name || 'Store', price, was,
    off: was && was > price ? Math.round((1 - price / was) * 100) : undefined,
    icon: 'pkg', tint: tintFor(p.id), rating: Number(p.rating) || 0, sold: String(p.totalSold || 0),
    categoryId: p.categoryId,
  }
}

const categories = computed(() => rawCats.value.map((c) => ({ id: c.id, name: c.name, icon: c.icon || 'box', tint: tintFor(c.id) })))
const pills = computed(() => [{ id: 'All', name: 'All' }, ...categories.value])

const filteredProducts = computed(() => {
  let list = rawProducts.value
  if (activeCategory.value !== 'All') list = list.filter((p) => p.categoryId === activeCategory.value)
  if (search.value) list = list.filter((p) => p.name.toLowerCase().includes(search.value.toLowerCase()))
  return list.map(mapProduct)
})

onMounted(async () => {
  try {
    const [cats, prods] = await Promise.all([
      productsService.categories().catch(() => []),
      productsService.list({ limit: 60 }).catch(() => []),
    ])
    rawCats.value = cats || []
    rawProducts.value = Array.isArray(prods) ? prods : (prods as any)?.items || []
  } catch { /* surfaced globally */ }
})
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:18px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Browse {{ categories.length }} categories</p>
      <div class="search" style="min-width:260px">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search products…" />
      </div>
    </div>

    <!-- Categories grid -->
    <div v-if="categories.length" class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <button
        v-for="c in categories"
        :key="c.id"
        class="cat-card"
        style="border:none;padding:0;cursor:pointer;background:transparent;text-align:left"
        @click="activeCategory = c.id"
      >
        <div class="img ph-stripe" style="height:130px;display:grid;place-items:center;position:relative" :style="{ outline: activeCategory === c.id ? '2px solid var(--accent)' : 'none' }">
          <AppTile :icon="c.icon" :tint="c.tint" :size="48" :radius="14" />
        </div>
        <div class="meta"><div class="n">{{ c.name }}</div></div>
      </button>
    </div>

    <!-- Category filter pills -->
    <div class="between" style="margin:6px 0 14px;flex-wrap:wrap;gap:10px">
      <h3 style="font-size:17px">Products</h3>
      <div class="center" style="gap:8px;flex-wrap:wrap">
        <button v-for="c in pills.slice(0, 6)" :key="c.id" :class="['btn btn-sm', activeCategory === c.id ? 'btn-dark' : 'btn-ghost']" @click="activeCategory = c.id">{{ c.name }}</button>
      </div>
    </div>

    <div v-if="filteredProducts.length" class="grid" style="grid-template-columns:repeat(4,1fr)">
      <ProductCard v-for="p in filteredProducts" :key="p.id" :product="p" />
    </div>
    <div v-else class="card card-pad" style="text-align:center;color:var(--muted);padding:40px">No products in this category yet.</div>
  </div>
</template>
