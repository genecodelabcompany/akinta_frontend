<script setup lang="ts">
import { computed, inject } from 'vue'
import { buyerProducts } from '@/data/buyer'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppTile from '@/components/AppTile.vue'
import { useRouter } from 'vue-router'

const store  = inject(BuyerStoreKey)!
const router = useRouter()

const items = computed(() => buyerProducts.filter(p => store.wishlist.value.includes(p.id)))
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
