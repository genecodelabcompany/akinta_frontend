import type { NavItem } from '@/types'

export interface AdminSeller {
  name: string
  cat: string
  plan: string
  orders: number
  rev: number
  rating: number
  status: string
  joined: string
  tint: string
}

export interface AdminTxn {
  id: string
  type: string
  party: string
  method: string
  status: string
  fee: number
  amount: number
}

export interface AdminDispute {
  id: string
  order: string
  buyer: string
  seller: string
  reason: string
  age: string
  status: string
  amount: number
}

export interface RevenueSource {
  l: string
  amt: number
  v: number
  c: string
}

export const adminSellers: AdminSeller[] = [
  { name: 'Boss Wear GH',     cat: 'Fashion',     plan: 'Pro',     orders: 1240, rev: 89400,  rating: 4.9, status: 'active',    joined: 'Jan 2024', tint: 'green'  },
  { name: 'Top Notch Phones', cat: 'Electronics', plan: 'Pro',     orders: 2180, rev: 246800, rating: 4.7, status: 'active',    joined: 'Nov 2023', tint: 'blue'   },
  { name: 'Selina Stores',    cat: 'Beauty',      plan: 'Starter', orders: 560,  rev: 42300,  rating: 4.6, status: 'active',    joined: 'Feb 2024', tint: 'rose'   },
  { name: 'Beauty Hub',       cat: 'Beauty',      plan: 'Free',    orders: 130,  rev: 9800,   rating: 4.8, status: 'active',    joined: 'Apr 2024', tint: 'violet' },
  { name: 'Manny Mart',       cat: 'Groceries',   plan: 'Starter', orders: 340,  rev: 28600,  rating: 4.5, status: 'pending',   joined: 'May 2024', tint: 'gold'   },
  { name: 'Style Queens',     cat: 'Fashion',     plan: 'Pro',     orders: 890,  rev: 67200,  rating: 4.8, status: 'active',    joined: 'Dec 2023', tint: 'rose'   },
  { name: 'Fresh Greens',     cat: 'Groceries',   plan: 'Free',    orders: 45,   rev: 3200,   rating: 3.2, status: 'suspended', joined: 'May 2024', tint: 'teal'   },
  { name: 'PhoneWorld GH',    cat: 'Electronics', plan: 'Starter', orders: 680,  rev: 54100,  rating: 4.4, status: 'active',    joined: 'Mar 2024', tint: 'blue'   },
]

export const adminTxns: AdminTxn[] = [
  { id: 'TXN-001', type: 'Sale',         party: 'Boss Wear GH → Ama Owusu',        method: 'KINTA Wallet', status: 'completed',  fee: 17,  amount: 340   },
  { id: 'TXN-002', type: 'Payout',       party: 'Top Notch Phones',                method: 'Bank transfer', status: 'completed', fee: 0,   amount: 12400 },
  { id: 'TXN-003', type: 'Subscription', party: 'Boss Wear GH · Pro Plan',         method: 'Card',          status: 'completed', fee: 0,   amount: 149   },
  { id: 'TXN-004', type: 'Refund',       party: 'Esi Bonsu → Top Notch Phones',    method: 'KINTA Wallet',  status: 'completed', fee: 0,   amount: 219   },
  { id: 'TXN-005', type: 'Sale',         party: 'Selina Stores → Wanjiru Kamau',   method: 'MoMo',          status: 'completed', fee: 5.3, amount: 150   },
  { id: 'TXN-006', type: 'Sourcing fee', party: 'Import lot #SR-220',              method: 'KINTA Wallet',  status: 'processing',fee: 0,   amount: 1200  },
  { id: 'TXN-007', type: 'Sale',         party: 'Beauty Hub → Fatima Bello',       method: 'MoMo',          status: 'completed', fee: 9.5, amount: 190   },
  { id: 'TXN-008', type: 'Payout',       party: 'Selina Stores',                   method: 'MoMo',          status: 'pending',   fee: 0,   amount: 3800  },
]

export const adminDisputes: AdminDispute[] = [
  { id: 'DSP-001', order: 'KNT12338', buyer: 'Esi Bonsu',    seller: 'Top Notch Phones', reason: 'Item not received',    age: '3 days', status: 'open',      amount: 219 },
  { id: 'DSP-002', order: 'KNT12290', buyer: 'Amara Diallo', seller: 'Manny Mart',       reason: 'Wrong item sent',       age: '1 day',  status: 'open',      amount: 85  },
  { id: 'DSP-003', order: 'KNT12185', buyer: 'Nana Akua',    seller: 'Boss Wear GH',     reason: 'Item not as described', age: '5 days', status: 'resolved',  amount: 120 },
  { id: 'DSP-004', order: 'KNT12102', buyer: 'Emeka Eze',    seller: 'Selina Stores',    reason: 'Damaged on delivery',   age: '2 days', status: 'open',      amount: 95  },
  { id: 'DSP-005', order: 'KNT11980', buyer: 'Grace Osei',   seller: 'Beauty Hub',       reason: 'Counterfeit product',   age: '8 days', status: 'escalated', amount: 340 },
  { id: 'DSP-006', order: 'KNT11820', buyer: 'Kweku Asante', seller: 'Style Queens',     reason: 'Delivery delay',        age: '2 days', status: 'resolved',  amount: 210 },
]

export const revenueSources: RevenueSource[] = [
  { l: 'Transaction fees', amt: 68400, v: 38, c: '#16A34A' },
  { l: 'Subscriptions',    amt: 42690, v: 24, c: '#3B82F6' },
  { l: 'Sourcing margin',  amt: 28800, v: 16, c: '#8B5CF6' },
  { l: 'Logistics cut',    amt: 21600, v: 12, c: '#F59E0B' },
  { l: 'Ads & promotions', amt: 18000, v: 10, c: '#EF4444' },
]

export const adminNavItems: NavItem[] = [
  { id: 'dashboard',    label: 'Dashboard',         icon: 'grid',     path: '/admin/dashboard'    },
  { id: 'sellers',      label: 'Sellers',           icon: 'bag',      path: '/admin/sellers' },
  { id: 'customers',    label: 'Customers',         icon: 'users',    path: '/admin/customers'    },
  { id: 'riders',       label: 'Riders / Partners', icon: 'truck',    path: '/admin/riders'       },
  { id: 'orders',       label: 'Orders',            icon: 'box',      path: '/admin/orders'       },
  { id: 'transactions', label: 'Transactions',      icon: 'receipt',  path: '/admin/transactions' },
  { id: 'escrow',       label: 'Escrow Control',    icon: 'shield',   path: '/admin/escrow' },
  { id: 'products',     label: 'Products',          icon: 'layers',   path: '/admin/products'     },
  { id: 'sourcing',     label: 'China Sourcing',    icon: 'globe',    path: '/admin/sourcing'     },
  { id: 'logistics',    label: 'Logistics',         icon: 'truck',    path: '/admin/logistics'    },
  { id: 'disputes',     label: 'Disputes',          icon: 'help',     path: '/admin/disputes' },
  { id: 'analytics',    label: 'Revenue Analytics', icon: 'chartBar', path: '/admin/analytics'    },
  { id: 'marketing',    label: 'Marketing',         icon: 'megaphone',path: '/admin/marketing'    },
  { id: 'subscriptions',label: 'Subscriptions',     icon: 'crown',    path: '/admin/subscriptions'},
  { id: 'settings',     label: 'System Settings',   icon: 'settings', path: '/admin/settings'     },
  { id: 'support',      label: 'Support Tickets',   icon: 'receipt',  path: '/admin/support'      },
]

export const adminNavFootItems: NavItem[] = [
  { id: 'staff', label: 'Team',          icon: 'users',  path: '/admin/staff' },
  { id: 'audit', label: 'Audit Log',     icon: 'eye',    path: '/admin/audit' },
  { id: 'api',   label: 'API & Webhooks',icon: 'server', path: '/admin/api'   },
]

export const adminGmv    = [210, 248, 286, 342, 318, 389]
export const adminMonths = ['Dec','Jan','Feb','Mar','Apr','May']

export const ROUTE_META: Record<string, [string, string]> = {
  dashboard:    ['Dashboard',         'Overview of KINTA platform performance'],
  sellers:      ['Sellers',           'Manage every business on KINTA'],
  customers:    ['Customers',         'All registered users across Africa'],
  riders:       ['Riders / Partners', 'Delivery network and partners'],
  orders:       ['Orders',            'Every order across the marketplace'],
  transactions: ['Transactions',      'Platform-wide money movement'],
  escrow:       ['Escrow Control',    'Hold, release and refund funds'],
  products:     ['Products',          'Full marketplace catalog'],
  sourcing:     ['China Sourcing',    'Import and supplier orchestration'],
  logistics:    ['Delivery & Logistics','Fulfilment network'],
  disputes:     ['Disputes',          'Resolution center'],
  analytics:    ['Revenue Analytics', 'Financial performance'],
  marketing:    ['Marketing',         'Campaigns and promotions'],
  subscriptions:['Subscriptions',     'Plans and billing'],
  settings:     ['System Settings',   'Platform configuration'],
  support:      ['Support Tickets',   'Customer and seller support'],
  audit:        ['Audit Log',         'All admin actions'],
  api:          ['API & Webhooks',    'Developer integrations'],
}
