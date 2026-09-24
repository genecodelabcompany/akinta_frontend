import { ref, computed, watch } from 'vue'
import type { BuyerProduct, CartItem } from '@/data/buyer'

const WISHLIST_KEY = 'kinta_wishlist'

function loadWishlist(): string[] {
  try { return JSON.parse(localStorage.getItem(WISHLIST_KEY) ?? '[]') } catch { return [] }
}

function saveWishlist(ids: string[]) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids))
}

const cart = ref<CartItem[]>([])
const wishlist = ref<string[]>(loadWishlist())

export function useBuyerStore() {
  const cartCount = computed(() => cart.value.reduce((s, c) => s + c.qty, 0))
  const cartTotal = computed(() => cart.value.reduce((s, c) => s + c.product.price * c.qty, 0))

  watch(wishlist, saveWishlist, { deep: true })

  function addToCart(product: BuyerProduct, qty = 1) {
    const existing = cart.value.find(c => c.product.id === product.id)
    if (existing) existing.qty += qty
    else cart.value.push({ product, qty })
  }

  function changeQty(productId: string, delta: number) {
    const item = cart.value.find(c => c.product.id === productId)
    if (item) item.qty = Math.max(1, item.qty + delta)
  }

  function removeItem(productId: string) {
    cart.value = cart.value.filter(c => c.product.id !== productId)
  }

  function toggleWishlist(productId: string) {
    if (wishlist.value.includes(productId)) {
      wishlist.value = wishlist.value.filter(id => id !== productId)
    } else {
      wishlist.value.push(productId)
    }
  }

  function clearCart() {
    cart.value = []
  }

  return { cart, wishlist, cartCount, cartTotal, addToCart, changeQty, removeItem, toggleWishlist, clearCart }
}
