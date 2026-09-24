export interface Currency {
  symbol: string
  rate: number
  label: string
  name: string
}

export interface Product {
  id: string
  name: string
  cat: string
  price: number
  sold: number
  stock: number
  status: string
  icon: string
  tint: string
  rating: number
  image?: string
}

export interface Order {
  id: string
  customer: string
  product: string
  icon: string
  tint: string
  amount: number
  date: string
  time: string
  escrow: string
  delivery: string
  payment: string
}

export interface WalletTxn {
  id: number
  kind: string
  ref: string
  date: string
  amount: number
  dir: 'in' | 'out'
}

export interface EscrowItem {
  id: string
  customer: string
  product: string
  amount: number
  held: string
  state: string
}

export interface NavItem {
  id: string
  label: string
  icon: string
  path: string
  badge?: string
  tag?: string
}

export interface Customer {
  name: string
  orders: number
  spent: number
  last: string
  tier: string
}

export type TintKey = 'slate' | 'green' | 'blue' | 'gold' | 'violet' | 'rose' | 'teal'
export type CurrencyCode = 'GHS' | 'NGN' | 'KES' | 'ZAR'

export type FmtFn = (amount: number, opts?: { decimals?: number; tight?: boolean }) => string
