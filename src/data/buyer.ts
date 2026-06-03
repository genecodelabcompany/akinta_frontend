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
}

export interface CartItem {
  product: BuyerProduct
  qty: number
}

export interface BuyerStore {
  name: string
  rating: number
  tint: string
  cat: string
  followers: string
}

export interface BuyerCategory {
  name: string
  items: number
  icon: string
  tint: string
}

export const buyerCategories: BuyerCategory[] = [
  { name: 'Electronics',   items: 1245, icon: 'box',   tint: 'blue'   },
  { name: 'Fashion',       items: 2034, icon: 'tag',   tint: 'rose'   },
  { name: 'Beauty',        items: 1520, icon: 'gift',  tint: 'violet' },
  { name: 'Home & Living', items: 1230, icon: 'home',  tint: 'gold'   },
  { name: 'Phones',        items: 945,  icon: 'box',   tint: 'teal'   },
  { name: 'Groceries',     items: 1820, icon: 'cart',  tint: 'green'  },
  { name: 'Sports',        items: 640,  icon: 'flame', tint: 'rose'   },
  { name: 'Kids',          items: 760,  icon: 'gift',  tint: 'blue'   },
]

export const buyerStores: BuyerStore[] = [
  { name: 'Life Essentials',  rating: 4.8, tint: 'slate',  cat: 'Groceries',   followers: '12.4k' },
  { name: 'Selina Stores',    rating: 4.6, tint: 'rose',   cat: 'Beauty',      followers: '9.1k'  },
  { name: 'Top Notch Phones', rating: 4.7, tint: 'blue',   cat: 'Electronics', followers: '18.7k' },
  { name: 'Beauty Hub',       rating: 4.8, tint: 'violet', cat: 'Beauty',      followers: '7.7k'  },
  { name: 'Manny Mart',       rating: 4.5, tint: 'gold',   cat: 'Groceries',   followers: '5.2k'  },
  { name: 'Boss Wear GH',     rating: 4.9, tint: 'green',  cat: 'Fashion',     followers: '21.0k' },
]

export const buyerProducts: BuyerProduct[] = [
  { id: 'B1', name: 'Anker PowerBank 20,000mAh', store: 'Top Notch Phones', price: 219, was: 299, off: 26, icon: 'box',   tint: 'slate',  rating: 4.7, sold: '1.2k' },
  { id: 'B2', name: 'Wireless Earbuds Pro',       store: 'Top Notch Phones', price: 285, was: 340, off: 16, icon: 'box',   tint: 'teal',   rating: 4.5, sold: '860'  },
  { id: 'B3', name: 'Ankara Print Dress',         store: 'Boss Wear GH',     price: 210, was: 260, off: 19, icon: 'tag',   tint: 'rose',   rating: 4.9, sold: '430'  },
  { id: 'B4', name: 'Shea Butter Set (3pc)',      store: 'Selina Stores',    price: 95,  was: 130, off: 27, icon: 'gift',  tint: 'violet', rating: 4.8, sold: '2.1k' },
  { id: 'B5', name: 'Classic Black T-Shirt',      store: 'Boss Wear GH',     price: 120, was: 150, off: 20, icon: 'tag',   tint: 'slate',  rating: 4.8, sold: '1.6k' },
  { id: 'B6', name: "Men's Wrist Watch",          store: 'Top Notch Phones', price: 320, was: 420, off: 24, icon: 'clock', tint: 'gold',   rating: 4.6, sold: '310'  },
  { id: 'B7', name: 'Leather Side Bag',           store: 'Beauty Hub',       price: 240, was: 300, off: 20, icon: 'bag',   tint: 'gold',   rating: 4.9, sold: '540'  },
  { id: 'B8', name: 'White Canvas Sneakers',      store: 'Boss Wear GH',     price: 175, was: 220, off: 20, icon: 'bag',   tint: 'blue',   rating: 4.7, sold: '980'  },
]

export const buyerOrders = [
  { id: 'KNT12345', item: 'Smart Watch Series 7',  icon: 'clock', tint: 'slate',  amount: 340, store: 'Top Notch Phones', badge: 'Shipped',    date: 'May 20', stage: 4 },
  { id: 'KNT12344', item: 'Shea Butter Set (3pc)', icon: 'gift',  tint: 'violet', amount: 95,  store: 'Selina Stores',    badge: 'Processing', date: 'May 19', stage: 2 },
  { id: 'KNT12343', item: 'Wireless Headphones',   icon: 'box',   tint: 'teal',   amount: 285, store: 'Top Notch Phones', badge: 'Delivered',  date: 'May 18', stage: 5 },
]

export const buyerWalletTxns = [
  { k: 'Cashback reward',  r: 'Order #KNT12343',    d: 'May 18', a: 14,  dir: 'in'  },
  { k: 'Wallet top-up',    r: 'Mobile Money',        d: 'May 17', a: 200, dir: 'in'  },
  { k: 'Order payment',    r: 'Order #KNT12344',    d: 'May 17', a: 95,  dir: 'out' },
  { k: 'Referral reward',  r: 'Kofi joined KINTA',  d: 'May 15', a: 20,  dir: 'in'  },
  { k: 'Order payment',    r: 'Order #KNT12343',    d: 'May 14', a: 285, dir: 'out' },
]

export const quickTiles = [
  { name: 'Top Categories', sub: 'Explore all',    icon: 'grid',  tint: 'green'  },
  { name: 'KINTA Mall',     sub: 'Official Store', icon: 'bag',   tint: 'gold'   },
  { name: 'Deals',          sub: 'Hot offers',     icon: 'flame', tint: 'rose'   },
  { name: 'Buy from China', sub: 'Import easily',  icon: 'globe', tint: 'blue'   },
  { name: 'Gift Cards',     sub: 'For everyone',   icon: 'gift',  tint: 'violet' },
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
  { id: 'help',     label: 'Help & Support', icon: 'help',     path: '/buyer/help'     },
  { id: 'settings', label: 'Settings',       icon: 'settings', path: '/buyer/settings' },
]
