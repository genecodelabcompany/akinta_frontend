import type { NavItem } from '@/types'

export interface BuyerProduct {
  id: string
  name: string
  store: string
  price: number
  was?: number
  off?: number
  icon: string
  tint: string
  rating: number
  sold: string
  image?: string
  description?: string
}

export interface CartItem {
  product: BuyerProduct
  qty: number
}

export interface BuyerStore {
  id: string
  name: string
  rating: number
  reviews: number
  tint: string
  cat: string
  followers: string
  phone?: string
  description?: string
  joined?: string
}

export interface BuyerCategory {
  name: string
  items: number
  icon: string
  tint: string
}

export const buyerCategories: BuyerCategory[] = []

export const buyerStores: BuyerStore[] = []

export const buyerProducts: BuyerProduct[] = []

export const quickTiles = [
  { name: 'Top Categories', sub: 'Explore all',    icon: 'grid',  tint: 'green',  route: '/buyer/categories' },
  { name: 'KINTA Mall',     sub: 'Official Store', icon: 'bag',   tint: 'gold',   route: '/buyer/stores'     },
  { name: 'Deals',          sub: 'Hot offers',     icon: 'flame', tint: 'rose',   route: '/buyer/home'       },
  { name: 'Buy from China', sub: 'Import easily',  icon: 'globe', tint: 'blue',   route: '/seller/sourcing'  },
  { name: 'Gift Cards',     sub: 'For everyone',   icon: 'gift',  tint: 'violet', route: '/buyer/wishlist'   },
]

export const buyerNavItems: NavItem[] = [
  { id: 'home',       label: 'Home',       icon: 'home',     path: '/buyer/home'       },
  { id: 'categories', label: 'Categories', icon: 'grid',     path: '/buyer/categories' },
  { id: 'stores',     label: 'Stores',     icon: 'bag',      path: '/buyer/stores'     },
  { id: 'orders',     label: 'Orders',     icon: 'box',      path: '/buyer/orders'     },
  { id: 'messages',   label: 'Messages',   icon: 'whatsapp', path: '/buyer/messages',  badge: '3' },
  { id: 'wishlist',   label: 'Wishlist',   icon: 'star',     path: '/buyer/wishlist'   },
  { id: 'wallet',     label: 'Wallet',     icon: 'wallet',   path: '/buyer/wallet'     },
  { id: 'addresses',  label: 'Addresses',  icon: 'globe',    path: '/buyer/addresses'  },
]

export const buyerNavFootItems: NavItem[] = [
  { id: 'referrals', label: 'Refer & Earn',   icon: 'gift',     path: '/buyer/referrals' },
  { id: 'help',      label: 'Help & Support', icon: 'help',     path: '/buyer/help'      },
  { id: 'settings',  label: 'Settings',       icon: 'settings', path: '/buyer/settings'  },
]