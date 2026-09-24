<script setup lang="ts">
import { inject } from 'vue'
import type { BuyerProduct } from '@/data/buyer'
import { BuyerStoreKey, OpenBuyerProductKey } from '@/composables/buyerKeys'
import { TINTS } from '@/data'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const props = defineProps<{
  product: BuyerProduct
}>()

const store       = inject(BuyerStoreKey)!
const openProduct = inject(OpenBuyerProductKey)!

const isWished = () => store.wishlist.value.includes(props.product.id)

function tintBg(tint: string) {
  const c = TINTS[tint]?.[0] ?? '#f1f5f9'
  return `linear-gradient(145deg, ${c} 0%, ${c}cc 100%)`
}
</script>

<template>
  <div class="mp-card" @click="openProduct(product)">
    <div
      class="img"
      style="height:158px;position:relative;display:grid;place-items:center;overflow:hidden"
      :style="{ background: tintBg(product.tint) }"
    >
      <span v-if="product.off" class="off-badge">-{{ product.off }}%</span>
      <button
        :class="['heart', isWished() ? 'on' : '']"
        @click.stop="store.toggleWishlist(product.id)"
        style="position:absolute;top:9px;right:9px;width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,.92);display:grid;place-items:center;border:none;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.1);z-index:2"
      >
        <AppIcon name="heart" :size="15" :style="{ color: isWished() ? 'var(--danger)' : 'var(--muted)', fill: isWished() ? 'var(--danger)' : 'none' }" />
      </button>
      <img
        v-if="product.image"
        :src="product.image"
        :alt="product.name"
        style="width:100%;height:100%;object-fit:cover"
        loading="lazy"
      />
      <AppTile v-else :icon="product.icon" :tint="product.tint" :size="56" :radius="18" />
    </div>
    <div class="pb">
      <div class="st">{{ product.store }}</div>
      <div class="nm">{{ product.name }}</div>
      <div class="rt" style="margin-top:6px;display:inline-flex;align-items:center;gap:3px;font-size:12px;color:var(--muted)">
        <AppIcon name="star" :size="13" style="color:#F59E0B;fill:#F59E0B" />
        {{ product.rating }} · {{ product.sold }} sold
      </div>
      <div class="price-row">
        <span class="price-now">GH₵ {{ product.price }}</span>
        <span v-if="product.was" class="price-was">GH₵ {{ product.was }}</span>
      </div>
    </div>
  </div>
</template>
