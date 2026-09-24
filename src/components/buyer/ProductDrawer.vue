<script setup lang="ts">
import { ref, computed, inject, watch } from 'vue'
import type { BuyerProduct } from '@/data/buyer'
import { CurrencyKey } from '@/composables/useCurrency'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import { OpenBuyerCartKey } from '@/composables/buyerKeys'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const props = defineProps<{ product: BuyerProduct | null }>()
const emit  = defineEmits<{ close: [] }>()

const currency  = inject(CurrencyKey)!
const fmt       = computed(() => currency.fmt.value)
const store     = inject(BuyerStoreKey)!
const openCart  = inject(OpenBuyerCartKey)!

const qty  = ref(1)
const open = computed(() => !!props.product)

watch(() => props.product, () => { qty.value = 1 })

const isWished = computed(() => props.product ? store.wishlist.value.includes(props.product.id) : false)

function addAndOpen() {
  if (props.product) {
    store.addToCart(props.product, qty.value)
    emit('close')
    openCart()
  }
}
</script>

<template>
  <Teleport to="body">
    <div :class="['drawer-scrim', open ? 'open' : '']" @click="emit('close')" />
    <div :class="['drawer', open ? 'open' : '']" style="width:480px">
      <template v-if="product">
        <div class="drawer-head">
          <div class="muted" style="font-size:12.5px;font-weight:600">{{ product.store }}</div>
          <button class="icon-btn" @click="emit('close')"><AppIcon name="x" /></button>
        </div>

        <div class="drawer-body">
          <div class="ph-stripe" style="height:230px;border-radius:16px;display:grid;place-items:center;margin-bottom:16px;position:relative">
            <span v-if="product.off" class="off-badge">-{{ product.off }}%</span>
            <img v-if="product.image" :src="product.image" :alt="product.name" style="width:100%;height:100%;object-fit:cover" />
            <AppTile v-else :icon="product.icon" :tint="product.tint" :size="72" :radius="18" />
          </div>

          <h3 style="font-size:19px">{{ product.name }}</h3>

          <div class="center" style="gap:10px;margin-top:8px;flex-wrap:wrap">
            <div class="center" style="gap:3px;font-size:13px;color:var(--muted)">
              <AppIcon name="star" :size="13" style="color:#F59E0B" />
              {{ product.rating }} · {{ product.sold }} sold
            </div>
            <span class="badge b-escrow no-dot">
              <AppIcon name="shield" :size="13" /> Escrow protected
            </span>
          </div>

          <div class="price-row" style="margin-top:14px">
            <span class="price-now" style="font-size:26px">{{ fmt(product.price) }}</span>
            <span v-if="product.was" class="price-was" style="font-size:15px">{{ fmt(product.was) }}</span>
          </div>

          <p class="muted" style="font-size:13.5px;line-height:1.6;margin-top:14px">
            {{ product.description || `Sold by ${product.store}. Ships nationwide in 2–4 days. Pay securely — funds are held in escrow until you confirm delivery.` }}
          </p>

          <div class="center" style="gap:12px;margin-top:18px">
            <span class="muted" style="font-size:13.5px;font-weight:600">Quantity</span>
            <div class="center" style="border:1px solid var(--border);border-radius:10px;overflow:hidden">
              <button class="btn-store" style="width:38px;margin:0;border-radius:0;border:none;padding:8px" @click="qty = Math.max(1, qty - 1)">−</button>
              <span style="width:40px;text-align:center;font-weight:700">{{ qty }}</span>
              <button class="btn-store" style="width:38px;margin:0;border-radius:0;border:none;padding:8px" @click="qty++">+</button>
            </div>
          </div>
        </div>

        <div style="padding:18px;border-top:1px solid var(--border);background:var(--surface);display:flex;gap:10px">
          <button
            class="icon-btn"
            style="width:46px;height:46px"
            @click="product && store.toggleWishlist(product.id)"
          >
            <AppIcon name="heart" :size="19" :style="{ color: isWished ? 'var(--danger)' : 'inherit', fill: isWished ? 'var(--danger)' : 'none' }" />
          </button>
          <button class="btn btn-ghost" @click="product && store.addToCart(product, qty)">
            <AppIcon name="cart" /> Add to cart
          </button>
          <button class="btn btn-primary" style="flex:1;justify-content:center" @click="addAndOpen">
            Buy now · {{ fmt(product.price * qty) }}
          </button>
        </div>
      </template>
    </div>
  </Teleport>
</template>
