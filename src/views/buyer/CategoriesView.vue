<script setup lang="ts">
import { ref, computed } from 'vue'
import { buyerCategories, buyerProducts } from '@/data/buyer'
import { TINTS } from '@/data'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const activeCategory = ref('All')
const search = ref('')

const cats = ['All', ...buyerCategories.map(c => c.name)]

const filteredProducts = computed(() => {
  let list = buyerProducts
  if (search.value) {
    list = list.filter(p => p.name.toLowerCase().includes(search.value.toLowerCase()))
  }
  return list
})
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:18px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">
        Browse {{ buyerCategories.length }} categories
      </p>
      <div class="search" style="min-width:260px">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search products…" />
      </div>
    </div>

    <!-- Categories grid -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <button
        v-for="c in buyerCategories"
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

    <div class="grid" style="grid-template-columns:repeat(4,1fr)">
      <ProductCard v-for="p in filteredProducts" :key="p.id" :product="p" />
    </div>
  </div>
</template>
