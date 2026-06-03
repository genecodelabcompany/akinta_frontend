import type { InjectionKey, Ref, ComputedRef } from 'vue'
import type { BuyerProduct, CartItem } from '@/data/buyer'

export interface BuyerStore {
  cart: Ref<CartItem[]>
  wishlist: Ref<string[]>
  cartCount: ComputedRef<number>
  cartTotal: ComputedRef<number>
  addToCart: (product: BuyerProduct, qty?: number) => void
  changeQty: (productId: string, delta: number) => void
  removeItem: (productId: string) => void
  toggleWishlist: (productId: string) => void
}

export const BuyerStoreKey: InjectionKey<BuyerStore> = Symbol('buyerStore')
export const OpenBuyerProductKey: InjectionKey<(p: BuyerProduct) => void> = Symbol('openBuyerProduct')
export const OpenBuyerCartKey: InjectionKey<() => void> = Symbol('openBuyerCart')
export const OpenBuyerAddMoneyKey: InjectionKey<() => void> = Symbol('openBuyerAddMoney')
