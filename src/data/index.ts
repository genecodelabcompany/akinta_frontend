import type { Currency, CurrencyCode, Product, Order, WalletTxn, EscrowItem, NavItem, Customer } from '@/types'

export const CURRENCIES: Record<CurrencyCode, Currency> = {
  GHS: { symbol: 'GH₵', rate: 1,     label: 'GH₵', name: 'Ghana Cedi' },
  NGN: { symbol: '₦',   rate: 108,   label: '₦',   name: 'Naira' },
  KES: { symbol: 'KSh', rate: 8.6,   label: 'KSh', name: 'Kenyan Shilling' },
  ZAR: { symbol: 'R',   rate: 1.18,  label: 'R',   name: 'Rand' },
}

export const TINTS: Record<string, [string, string]> = {
  slate:  ['#eef2f7', '#475569'],
  green:  ['#e3f5ea', '#15893f'],
  blue:   ['#e6effe', '#2563eb'],
  gold:   ['#fdf0db', '#b4730a'],
  violet: ['#efe9fd', '#6d28d9'],
  rose:   ['#fde9ec', '#c0392b'],
  teal:   ['#dff5f1', '#0e8e7f'],
}

export const products: Product[] = [
  { id: 'P-1001', name: 'Classic Black T-Shirt', cat: 'Fashion',     price: 120,  sold: 120, stock: 64,  status: 'active', icon: 'tag',   tint: 'slate',  rating: 4.8 },
  { id: 'P-1002', name: 'White Canvas Sneakers',  cat: 'Footwear',   price: 175,  sold: 85,  stock: 23,  status: 'active', icon: 'bag',   tint: 'blue',   rating: 4.7 },
  { id: 'P-1003', name: 'Leather Side Bag',       cat: 'Accessories',price: 240,  sold: 60,  stock: 8,   status: 'low',    icon: 'bag',   tint: 'gold',   rating: 4.9 },
  { id: 'P-1004', name: "Men's Wrist Watch",      cat: 'Accessories',price: 320,  sold: 45,  stock: 31,  status: 'active', icon: 'clock', tint: 'violet', rating: 4.6 },
  { id: 'P-1005', name: 'Ankara Print Dress',     cat: 'Fashion',    price: 210,  sold: 78,  stock: 42,  status: 'active', icon: 'tag',   tint: 'rose',   rating: 4.9 },
  { id: 'P-1006', name: 'Wireless Earbuds Pro',   cat: 'Electronics',price: 285,  sold: 52,  stock: 0,   status: 'draft',  icon: 'box',   tint: 'teal',   rating: 4.5 },
  { id: 'P-1007', name: 'Shea Butter Set (3pc)',  cat: 'Beauty',     price: 95,   sold: 140, stock: 96,  status: 'active', icon: 'gift',  tint: 'green',  rating: 4.8 },
  { id: 'P-1008', name: 'Power Bank 20,000mAh',   cat: 'Electronics',price: 219,  sold: 67,  stock: 14,  status: 'active', icon: 'box',   tint: 'slate',  rating: 4.7 },
]

export const orders: Order[] = [
  { id: 'KNT12345', customer: 'Ama Owusu',      product: 'Classic Black T-Shirt', icon: 'tag',   tint: 'slate',  amount: 340, date: 'May 18, 2024', time: '2:30 PM',  escrow: 'released', delivery: 'Delivered',  payment: 'Paid' },
  { id: 'KNT12344', customer: 'Tunde Bakare',   product: 'White Canvas Sneakers', icon: 'bag',   tint: 'blue',   amount: 280, date: 'May 18, 2024', time: '1:15 PM',  escrow: 'escrow',   delivery: 'Processing', payment: 'Held' },
  { id: 'KNT12343', customer: 'Zanele Dlamini', product: 'Leather Side Bag',      icon: 'bag',   tint: 'gold',   amount: 560, date: 'May 18, 2024', time: '11:50 AM', escrow: 'escrow',   delivery: 'Shipped',    payment: 'Held' },
  { id: 'KNT12342', customer: 'Kofi Mensah',    product: "Men's Wrist Watch",     icon: 'clock', tint: 'violet', amount: 220, date: 'May 18, 2024', time: '10:20 AM', escrow: 'released', delivery: 'Pending',    payment: 'Paid' },
  { id: 'KNT12341', customer: 'Wanjiru Kamau',  product: 'Ankara Print Dress',    icon: 'tag',   tint: 'rose',   amount: 150, date: 'May 18, 2024', time: '09:10 AM', escrow: 'released', delivery: 'Delivered',  payment: 'Paid' },
  { id: 'KNT12340', customer: 'Chinedu Obi',    product: 'Wireless Earbuds Pro',  icon: 'box',   tint: 'teal',   amount: 285, date: 'May 17, 2024', time: '06:40 PM', escrow: 'escrow',   delivery: 'Processing', payment: 'Held' },
  { id: 'KNT12339', customer: 'Fatima Bello',   product: 'Shea Butter Set (3pc)', icon: 'gift',  tint: 'green',  amount: 190, date: 'May 17, 2024', time: '04:05 PM', escrow: 'released', delivery: 'Delivered',  payment: 'Paid' },
  { id: 'KNT12338', customer: 'Esi Bonsu',      product: 'Power Bank 20,000mAh',  icon: 'box',   tint: 'slate',  amount: 219, date: 'May 17, 2024', time: '02:15 PM', escrow: 'disputed', delivery: 'Cancelled',  payment: 'Refunded' },
  { id: 'KNT12337', customer: 'David Otieno',   product: 'White Canvas Sneakers', icon: 'bag',   tint: 'blue',   amount: 175, date: 'May 17, 2024', time: '12:30 PM', escrow: 'released', delivery: 'Shipped',    payment: 'Paid' },
  { id: 'KNT12336', customer: 'Ngozi Eze',      product: 'Classic Black T-Shirt', icon: 'tag',   tint: 'slate',  amount: 120, date: 'May 16, 2024', time: '05:50 PM', escrow: 'escrow',   delivery: 'Pending',    payment: 'Held' },
]

export const salesSeries = [3200, 3850, 4100, 6560, 5200, 4650, 5800]
export const salesDays   = ['May 12','May 13','May 14','May 15','May 16','May 17','May 18']

export const orderStatus = [
  { name: 'Pending',    pct: 15, count: 24, color: '#F59E0B' },
  { name: 'Processing', pct: 24, count: 38, color: '#3B82F6' },
  { name: 'Shipped',    pct: 36, count: 56, color: '#16A34A' },
  { name: 'Delivered',  pct: 18, count: 28, color: '#8B5CF6' },
  { name: 'Cancelled',  pct: 7,  count: 10, color: '#EF4444' },
]

export const walletTxns: WalletTxn[] = [
  { id: 1, kind: 'Sale payout',     ref: 'Order #KNT12345',        date: 'May 18, 2024', amount: 340,  dir: 'in'  },
  { id: 2, kind: 'Escrow release',  ref: 'Order #KNT12341',        date: 'May 18, 2024', amount: 150,  dir: 'in'  },
  { id: 3, kind: 'Withdrawal',      ref: 'To MoMo · 024···891',    date: 'May 17, 2024', amount: 1200, dir: 'out' },
  { id: 4, kind: 'Referral reward', ref: 'Selina Stores joined',   date: 'May 17, 2024', amount: 45,   dir: 'in'  },
  { id: 5, kind: 'Sale payout',     ref: 'Order #KNT12339',        date: 'May 17, 2024', amount: 190,  dir: 'in'  },
  { id: 6, kind: 'Sourcing fee',    ref: 'Import lot #SR-220',     date: 'May 16, 2024', amount: 85,   dir: 'out' },
  { id: 7, kind: 'Sale payout',     ref: 'Order #KNT12337',        date: 'May 16, 2024', amount: 175,  dir: 'in'  },
]

export const escrowItems: EscrowItem[] = [
  { id: 'KNT12344', customer: 'Tunde Bakare',   product: 'White Canvas Sneakers', amount: 280, held: '2 days', state: 'held' },
  { id: 'KNT12343', customer: 'Zanele Dlamini', product: 'Leather Side Bag',      amount: 560, held: '2 days', state: 'held' },
  { id: 'KNT12340', customer: 'Chinedu Obi',    product: 'Wireless Earbuds Pro',  amount: 285, held: '1 day',  state: 'held' },
  { id: 'KNT12336', customer: 'Ngozi Eze',      product: 'Classic Black T-Shirt', amount: 120, held: '3 days', state: 'held' },
  { id: 'KNT12338', customer: 'Esi Bonsu',      product: 'Power Bank 20,000mAh',  amount: 219, held: '4 days', state: 'disputed' },
]

export const aiInsights = [
  { icon: 'arrowUp',  tint: 'green',  t1: 'Sales are up 18.6% this week',       t2: "You're outperforming 85% of sellers in Fashion & Accessories." },
  { icon: 'flame',    tint: 'gold',   t1: 'White Canvas Sneakers is trending',   t2: 'Searches up 40% — consider a featured boost while demand is high.' },
  { icon: 'pkg',      tint: 'rose',   t1: 'Leather Side Bag is low on stock',    t2: 'Only 8 left and selling ~3/day. Restock within 3 days to avoid lost sales.' },
  { icon: 'clock',    tint: 'blue',   t1: '24 orders awaiting confirmation',     t2: 'Confirm soon to protect your 98% response rate on WhatsApp.' },
]

export const topProducts = products.slice(0, 4).map(p => ({
  name: p.name, sold: p.sold, revenue: p.sold * p.price, icon: p.icon, tint: p.tint, max: 140,
}))

export const waCatalog = [
  { name: 'Classic Black T-Shirt', price: 120, icon: 'tag',  tint: 'slate' },
  { name: 'White Canvas Sneakers', price: 175, icon: 'bag',  tint: 'blue'  },
  { name: 'Ankara Print Dress',    price: 210, icon: 'tag',  tint: 'rose'  },
]

export const navItems: NavItem[] = [
  { id: 'dashboard',   label: 'Dashboard',          icon: 'grid',     path: '/seller/dashboard' },
  { id: 'products',    label: 'Products',            icon: 'box',      path: '/seller/products' },
  { id: 'orders',      label: 'Orders',              icon: 'bag',      path: '/seller/orders',      badge: '24' },
  { id: 'customers',   label: 'Customers',           icon: 'users',    path: '/seller/customers' },
  { id: 'reviews',     label: 'Reviews',             icon: 'star',     path: '/seller/reviews' },
  { id: 'analytics',   label: 'Analytics',           icon: 'chart',    path: '/seller/analytics' },
  { id: 'whatsapp',    label: 'WhatsApp Store',      icon: 'whatsapp', path: '/seller/whatsapp',    tag: 'New' },
  { id: 'ai',          label: 'AI Tools',            icon: 'sparkles', path: '/seller/ai' },
  { id: 'sourcing',    label: 'Sourcing from China', icon: 'globe',    path: '/seller/sourcing',    tag: 'New' },
  { id: 'shipping',    label: 'Shipping & Delivery', icon: 'truck',    path: '/seller/shipping' },
  { id: 'wallet',      label: 'Payments & Wallet',   icon: 'wallet',   path: '/seller/wallet' },
  { id: 'escrow',      label: 'Escrow',              icon: 'shield',   path: '/seller/escrow' },
  { id: 'referrals',   label: 'Referrals',           icon: 'gift',     path: '/seller/referrals' },
  { id: 'subscription',label: 'Subscription',        icon: 'crown',    path: '/seller/subscription' },
]

export const navFootItems: NavItem[] = [
  { id: 'settings', label: 'Store Settings', icon: 'settings', path: '/seller/settings' },
  { id: 'help',     label: 'Help & Support', icon: 'help',     path: '/seller/help' },
]

export const customersList: Customer[] = [
  { name: 'Ama Owusu',      orders: 12, spent: 3400, last: '2 days ago',   tier: 'Gold'   },
  { name: 'Tunde Bakare',   orders: 8,  spent: 2100, last: '1 week ago',   tier: 'Silver' },
  { name: 'Zanele Dlamini', orders: 23, spent: 6800, last: 'Today',        tier: 'Gold'   },
  { name: 'Kofi Mensah',    orders: 5,  spent: 1200, last: '3 weeks ago',  tier: 'Bronze' },
  { name: 'Wanjiru Kamau',  orders: 17, spent: 4900, last: 'Yesterday',    tier: 'Gold'   },
  { name: 'Chinedu Obi',    orders: 9,  spent: 2600, last: '4 days ago',   tier: 'Silver' },
  { name: 'Fatima Bello',   orders: 31, spent: 9100, last: 'Today',        tier: 'Gold'   },
  { name: 'Esi Bonsu',      orders: 6,  spent: 1500, last: '2 weeks ago',  tier: 'Bronze' },
  { name: 'David Otieno',   orders: 14, spent: 4200, last: '5 days ago',   tier: 'Silver' },
  { name: 'Ngozi Eze',      orders: 4,  spent: 980,  last: '1 month ago',  tier: 'Bronze' },
]
