<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { publicService, type MappedProduct, type MappedCategory } from '@/services/public'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const route = useRoute()

const categories = ref<MappedCategory[]>([])
const products = ref<MappedProduct[]>([])
const loading = ref(true)
const activeCategory = ref('All')
const search = ref('')

onMounted(async () => {
  if (route.query.q) search.value = String(route.query.q)

  try {
    const [c, p] = await Promise.allSettled([
      publicService.getCategories(),
      publicService.getProducts({ limit: 40 }),
    ])
    if (c.status === 'fulfilled' && c.value.length) categories.value = c.value
    if (p.status === 'fulfilled' && p.value.length) products.value = p.value
  } catch (e) {
    console.error('Failed to load categories/products', e)
  } finally {
    loading.value = false
  }
})

const cats = computed(() => ['All', ...categories.value.map(c => c.name)])

const filteredProducts = computed(() => {
  let list = products.value
  if (activeCategory.value !== 'All') {
    const cat = categories.value.find(c => c.name === activeCategory.value)
    if (cat) list = list.filter(p => p.tint === cat.tint)
  }
  if (search.value) list = list.filter(p => p.name.toLowerCase().includes(search.value.toLowerCase()))
  return list
})
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="empty" style="padding:80px 0">
      <div class="empty-icon"><AppIcon name="sparkles" :size="28" /></div>
      <p>Loading categories...</p>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:18px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">
          Browse {{ categories.length }} categories
        </p>
        <div class="search" style="min-width:260px">
          <AppIcon name="search" :size="17" />
          <input v-model="search" placeholder="Search products…" />
        </div>
      </div>

      <!-- Categories grid -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <button
          v-for="c in categories"
          :key="c.name"
          class="cat-card"
          style="border:none;padding:0;cursor:pointer;background:transparent;text-align:left"
          @click="activeCategory = c.name"
        >
          <div
            class="img ph-stripe"
            style="height:130px;display:grid;place-items:center;position:relative"
            :style="{ outline: activeCategory === c.name ? '2px solid var(--accent)' : 'none' }"
          >
            <AppTile :icon="c.icon" :tint="c.tint" :size="48" :radius="14" />
          </div>
          <div class="meta">
            <div class="n">{{ c.name }}</div>
            <div class="c">{{ c.items.toLocaleString() }} items</div>
          </div>
        </button>
      </div>

      <!-- Category filter pills -->
      <div class="between" style="margin:6px 0 14px;flex-wrap:wrap;gap:10px">
        <h3 style="font-size:17px">Trending Products</h3>
        <div class="center" style="gap:8px;flex-wrap:wrap">
          <button
            v-for="c in cats.slice(0,6)"
            :key="c"
            :class="['btn btn-sm', activeCategory===c ? 'btn-dark' : 'btn-ghost']"
            @click="activeCategory=c"
          >{{ c }}</button>
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="filteredProducts.length === 0 && !loading" class="empty" style="padding:60px 0">
        <div class="empty-icon"><AppIcon name="layers" :size="28" /></div>
        <h4>No products found</h4>
        <p>Try a different search or filter.</p>
      </div>

      <div v-else class="grid" style="grid-template-columns:repeat(4,1fr)">
        <ProductCard v-for="p in filteredProducts" :key="p.id" :product="p as any" />
      </div>
    </template>

  </div>
</template>