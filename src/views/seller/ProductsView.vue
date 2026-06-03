<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { products } from '@/data'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const view = ref<'grid'|'table'>('grid')
const cat = ref('All')
const search = ref('')

const cats = computed(() => ['All', ...Array.from(new Set(products.map(p => p.cat)))])
const list = computed(() => {
  let r = cat.value === 'All' ? products : products.filter(p => p.cat === cat.value)
  if (search.value) r = r.filter(p => p.name.toLowerCase().includes(search.value.toLowerCase()))
  return r
})
</script>

<template>
  <div class="view-anim">
    <PageHead title="Products" :sub="`${products.length} products in your catalog`">
      <div class="center" style="gap:10px">
        <button class="btn btn-ghost"><AppIcon name="upload" :size="16" /> Bulk upload</button>
        <button class="btn btn-primary"><AppIcon name="plus" :size="16" /> Add product</button>
      </div>
    </PageHead>

    <div class="between" style="margin-bottom:18px;flex-wrap:wrap;gap:12px">
      <div class="center" style="gap:8px;flex-wrap:wrap">
        <button
          v-for="c in cats" :key="c"
          :class="['btn btn-sm', cat===c ? 'btn-dark' : 'btn-ghost']"
          @click="cat=c"
        >{{ c }}</button>
      </div>
      <div class="center" style="gap:10px">
        <div class="search">
          <AppIcon name="search" :size="17" />
          <input v-model="search" placeholder="Search products…" />
        </div>
        <div class="seg">
          <button :class="view==='grid'?'on':''" @click="view='grid'">Grid</button>
          <button :class="view==='table'?'on':''" @click="view='table'">Table</button>
        </div>
      </div>
    </div>

    <!-- Grid view -->
    <div v-if="view==='grid'" class="grid" style="grid-template-columns:repeat(4,1fr)">
      <div v-for="p in list" :key="p.id" class="pcard">
        <div class="ph ph-stripe" style="height:150px">
          <span class="lab">product photo</span>
          <div style="position:absolute;top:10px;left:10px">
            <AppBadge :status="p.status" />
          </div>
          <div style="position:absolute;top:10px;right:10px">
            <AppTile :icon="p.icon" :tint="p.tint" :size="34" />
          </div>
        </div>
        <div class="pb">
          <div class="pcat">{{ p.cat }}</div>
          <div class="pn">{{ p.name }}</div>
          <div class="pf">
            <span class="price">{{ fmt(p.price) }}</span>
            <span class="cell-mut">{{ p.stock }} in stock</span>
          </div>
          <div class="center" style="gap:8px;margin-top:12px">
            <button class="btn btn-ghost btn-sm" style="flex:1;justify-content:center">
              <AppIcon name="edit" :size="14" /> Edit
            </button>
            <button class="icon-btn" style="width:36px;height:36px">
              <AppIcon name="eye" :size="16" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table view -->
    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr>
            <th>Product</th><th>Category</th><th>Price</th>
            <th>Stock</th><th>Sold</th><th>Status</th><th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in list" :key="p.id">
            <td>
              <div class="prod-cell">
                <AppTile :icon="p.icon" :tint="p.tint" />
                <div>
                  <div class="cell-strong">{{ p.name }}</div>
                  <div class="cell-mut">{{ p.id }}</div>
                </div>
              </div>
            </td>
            <td>{{ p.cat }}</td>
            <td class="cell-strong">{{ fmt(p.price) }}</td>
            <td>{{ p.stock }}</td>
            <td>{{ p.sold }}</td>
            <td><AppBadge :status="p.status" /></td>
            <td class="right">
              <button class="icon-btn" style="width:34px;height:34px">
                <AppIcon name="edit" :size="15" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
