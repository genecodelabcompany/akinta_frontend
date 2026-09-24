import type { NavItem } from '@/types'

export interface DeliveryJob {
  id: string
  order: string
  from: string
  to: string
  item: string
  icon: string
  tint: string
  buyer: string
  amount: number
  distance: string
  eta: string
  status: string
  priority: string
  attempts: number
  rider?: string
  paymentStatus?: string
  escrowStatus?: string
  date?: string
}

export interface Route {
  id: string
  stops: number
  distance: string
  eta: string
  earnings: number
  orders: string[]
  status: string
  stops_completed: number
  startCoords: [number, number]   // [lng, lat]
  endCoords:   [number, number]
  waypoints?:  [number, number][]
}

export interface RiderStats {
  name: string
  avatar: number
  status: string
  rating: number
  jobs_today: number
  earnings_today: number
  vehicle: string
  phone: string
  score?: number
  deliveries_total?: number
  coords?: [number, number]  // [lng, lat]
}

export interface LogisticsTxn {
  id: string
  order: string
  status: string
  earnings: number
  bonus: number
  fee: number
  date: string
}

export const deliveryJobs: DeliveryJob[] = [
  { id: 'JOB-2401', order: 'KNT12401', from: 'Tema Port', to: 'Accra Central', item: 'Electronics Bundle', icon: 'box', tint: 'blue', buyer: 'Esi Bonsu', amount: 180, distance: '24 km', eta: '2h 15m', status: 'in_transit', priority: 'urgent', attempts: 1, rider: 'Kwame Mensah', paymentStatus: 'paid', escrowStatus: 'held', date: 'Today 2:00 PM' },
  { id: 'JOB-2402', order: 'KNT12402', from: 'Osu', to: 'Dansoman', item: 'Fashion Items', icon: 'bag', tint: 'rose', buyer: 'Nana Akua', amount: 95, distance: '12 km', eta: '45m', status: 'picked_up', priority: 'normal', attempts: 1, rider: 'Ama Johnson', paymentStatus: 'paid', escrowStatus: 'held', date: 'Today 1:30 PM' },
  { id: 'JOB-2403', order: 'KNT12403', from: 'Makola', to: 'Kasoa', item: 'Groceries', icon: 'cart', tint: 'teal', buyer: 'Grace Osei', amount: 120, distance: '45 km', eta: '1h 30m', status: 'assigned', priority: 'normal', attempts: 0, rider: 'Esi Boateng', paymentStatus: 'pending', escrowStatus: 'pending', date: 'Today 12:00 PM' },
  { id: 'JOB-2404', order: 'KNT12404', from: 'Spintex', to: 'Airport', item: 'Medical Supplies', icon: 'heart', tint: 'green', buyer: 'Kweku Asante', amount: 140, distance: '18 km', eta: '50m', status: 'in_transit', priority: 'urgent', attempts: 1, rider: 'Kwame Mensah', paymentStatus: 'paid', escrowStatus: 'held', date: 'Today 11:45 AM' },
  { id: 'JOB-2405', order: 'KNT12405', from: 'Kaneshie', to: 'Teshie', item: 'Beauty Products', icon: 'sparkles', tint: 'violet', buyer: 'Fatima Bello', amount: 75, distance: '8 km', eta: '—', status: 'delivered', priority: 'normal', attempts: 1, rider: 'Ama Johnson', paymentStatus: 'paid', escrowStatus: 'released', date: 'Today 10:20 AM' },
  { id: 'JOB-2406', order: 'KNT12406', from: 'Accra New Town', to: 'Ashiaman', item: 'Phone Accessories', icon: 'zap', tint: 'gold', buyer: 'Emeka Eze', amount: 110, distance: '28 km', eta: '1h 5m', status: 'accepted', priority: 'normal', attempts: 0, rider: 'Kofi Asare', paymentStatus: 'pending', escrowStatus: 'pending', date: 'Today 9:00 AM' },
  { id: 'JOB-2407', order: 'KNT12407', from: 'Tema', to: 'East Legon', item: 'Furniture Parts', icon: 'box', tint: 'blue', buyer: 'Amara Diallo', amount: 210, distance: '52 km', eta: '2h 20m', status: 'assigned', priority: 'normal', attempts: 0, rider: 'Esi Boateng', paymentStatus: 'pending', escrowStatus: 'pending', date: 'Yesterday 5:00 PM' },
  { id: 'JOB-2408', order: 'KNT12408', from: 'Jamestown', to: 'Weija', item: 'Office Supplies', icon: 'bag', tint: 'teal', buyer: 'Wanjiru Kamau', amount: 95, distance: '16 km', eta: '40m', status: 'in_transit', priority: 'normal', attempts: 1, rider: 'Kwame Mensah', paymentStatus: 'paid', escrowStatus: 'held', date: 'Yesterday 4:00 PM' },
  { id: 'JOB-2409', order: 'KNT12409', from: 'Circle', to: 'Adenta', item: 'Clothing Bundle', icon: 'bag', tint: 'rose', buyer: 'Abena Mensah', amount: 65, distance: '22 km', eta: '—', status: 'failed', priority: 'normal', attempts: 2, rider: 'Kofi Asare', paymentStatus: 'pending', escrowStatus: 'held', date: 'Yesterday 2:30 PM' },
  { id: 'JOB-2410', order: 'KNT12410', from: 'Labone', to: 'Achimota', item: 'Electronics', icon: 'zap', tint: 'violet', buyer: 'Yaw Darko', amount: 320, distance: '19 km', eta: '—', status: 'delivered', priority: 'urgent', attempts: 1, rider: 'Ama Johnson', paymentStatus: 'paid', escrowStatus: 'released', date: 'Yesterday 1:00 PM' },
  { id: 'JOB-2411', order: 'KNT12411', from: 'Haatso', to: 'Madina', item: 'Food Package', icon: 'cart', tint: 'green', buyer: 'Efua Asante', amount: 45, distance: '6 km', eta: '20m', status: 'picked_up', priority: 'normal', attempts: 1, rider: 'Esi Boateng', paymentStatus: 'paid', escrowStatus: 'held', date: 'Today 3:00 PM' },
  { id: 'JOB-2412', order: 'KNT12412', from: 'Kotoka', to: 'Dzorwulu', item: 'Fragile Items', icon: 'heart', tint: 'gold', buyer: 'Mensah Owusu', amount: 280, distance: '9 km', eta: '35m', status: 'disputed', priority: 'urgent', attempts: 2, rider: 'Kofi Asare', paymentStatus: 'held', escrowStatus: 'disputed', date: 'Yesterday 11:00 AM' },
]

export const routes: Route[] = [
  {
    id: 'RT-001', stops: 12, distance: '64 km', eta: '4h 20m', earnings: 580,
    orders: ['KNT12401', 'KNT12402', 'KNT12403', 'KNT12404'], status: 'active', stops_completed: 7,
    startCoords: [-0.003, 5.630],   // Tema Port
    endCoords:   [-0.207, 5.545],   // Accra Central
    waypoints:   [[-0.071, 5.621], [-0.135, 5.582], [-0.169, 5.560]],
  },
  {
    id: 'RT-002', stops: 8, distance: '42 km', eta: '2h 50m', earnings: 340,
    orders: ['KNT12405', 'KNT12406'], status: 'active', stops_completed: 4,
    startCoords: [-0.176, 5.568],   // Osu
    endCoords:   [-0.262, 5.551],   // Dansoman
    waypoints:   [[-0.210, 5.558]],
  },
  {
    id: 'RT-003', stops: 10, distance: '58 km', eta: '3h 40m', earnings: 480,
    orders: ['KNT12407', 'KNT12408'], status: 'pending', stops_completed: 0,
    startCoords: [-0.003, 5.630],   // Tema
    endCoords:   [-0.187, 5.603],   // Airport Area
    waypoints:   [[-0.090, 5.618], [-0.140, 5.610]],
  },
]

export const riderStats: RiderStats[] = [
  { name: 'Kwame Mensah',  avatar: 1, status: 'active',  rating: 4.9, jobs_today: 12, earnings_today: 560, vehicle: 'Motorcycle', phone: '+233 24 123 4567', score: 98, deliveries_total: 1248, coords: [-0.071, 5.621] },
  { name: 'Ama Johnson',   avatar: 2, status: 'active',  rating: 4.8, jobs_today: 9,  earnings_today: 420, vehicle: 'Motorbike',  phone: '+233 24 234 5678', score: 94, deliveries_total: 876,  coords: [-0.210, 5.558] },
  { name: 'Kofi Asare',    avatar: 3, status: 'offline', rating: 4.6, jobs_today: 0,  earnings_today: 0,   vehicle: 'Bicycle',    phone: '+233 24 345 6789', score: 82, deliveries_total: 524,  coords: [-0.187, 5.570] },
  { name: 'Esi Boateng',   avatar: 4, status: 'active',  rating: 4.7, jobs_today: 15, earnings_today: 680, vehicle: 'Motorcycle', phone: '+233 24 456 7890', score: 91, deliveries_total: 1102, coords: [-0.135, 5.582] },
]

export const logisticsTxns: LogisticsTxn[] = [
  { id: 'TXN-LG-001', order: 'KNT12401', status: 'completed', earnings: 180, bonus: 20, fee: -8,    date: 'Today 2:30 PM' },
  { id: 'TXN-LG-002', order: 'KNT12402', status: 'completed', earnings: 95,  bonus: 10, fee: -4.75, date: 'Today 1:15 PM' },
  { id: 'TXN-LG-003', order: 'KNT12403', status: 'pending',   earnings: 120, bonus: 0,  fee: -6,    date: 'Today 12:00 PM' },
  { id: 'TXN-LG-004', order: 'KNT12404', status: 'completed', earnings: 140, bonus: 25, fee: -7,    date: 'Yesterday 5:45 PM' },
  { id: 'TXN-LG-005', order: 'KNT12405', status: 'completed', earnings: 75,  bonus: 0,  fee: -3.75, date: 'Yesterday 3:20 PM' },
  { id: 'TXN-LG-006', order: 'KNT12406', status: 'pending',   earnings: 110, bonus: 0,  fee: -5.5,  date: 'Yesterday 11:00 AM' },
]

export const logisticsNavItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard',     icon: 'home',     path: '/logistics/dashboard' },
  { id: 'jobs',      label: 'Deliveries',    icon: 'box',      path: '/logistics/jobs',      badge: '8' },
  { id: 'routes',    label: 'Route Planner', icon: 'map',      path: '/logistics/routes' },
  { id: 'earnings',  label: 'Wallet',        icon: 'wallet',   path: '/logistics/earnings' },
  { id: 'team',      label: 'My Team',       icon: 'users',    path: '/logistics/team' },
]

export const logisticsNavFootItems: NavItem[] = [
  { id: 'settings', label: 'Settings', icon: 'settings', path: '/logistics/settings' },
]

export const ROUTE_META_LOGISTICS: Record<string, [string, string]> = {
  dashboard: ['Control Centre',    'Live operations overview'],
  jobs:      ['Delivery Jobs',     'All assignments and statuses'],
  routes:    ['Route Planner',     'Optimised delivery routes'],
  earnings:  ['Wallet & Earnings', 'Income, bonuses and payouts'],
  team:      ['Driver Team',       'Riders and performance'],
  settings:  ['Settings',          'Account and vehicle preferences'],
}

export const TINTS: Record<string, [string, string]> = {
  green:  ['#e7f6ec', '#16A34A'],
  blue:   ['#e5eefe', '#3B82F6'],
  gold:   ['#FEF3E2', '#F59E0B'],
  rose:   ['#fde8ee', '#e91e63'],
  violet: ['#EFE9FD', '#8B5CF6'],
  teal:   ['#e5f8f8', '#0d9488'],
  slate:  ['#f1f5f9', '#64748B'],
}
