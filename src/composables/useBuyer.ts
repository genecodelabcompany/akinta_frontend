import { ref, computed } from 'vue'
import type { BuyerProduct, CartItem } from '@/data/buyer'

const cart = ref<CartItem[]>([])
const wishlist = ref<string[]>(['B3'])

export function useBuyerStore() {
  const cartCount = computed(() => cart.value.reduce((s, c) => s + c.qty, 0))
  const cartTotal = computed(() => cart.value.reduce((s, c) => s + c.product.price * c.qty, 0))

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

  return { cart, wishlist, cartCount, cartTotal, addToCart, changeQty, removeItem, toggleWishlist }
}
