import { ref } from 'vue'
import api from '@/services/api'

export type BuyerOrder = {
  id: string; item: string; icon: string; tint: string
  amount: number; store: string; badge: string; date: string; stage: number
  image?: string
  productId?: string
}

const orders = ref<BuyerOrder[]>([])
const loaded = ref(false)

function stageFromStatus(status: string): number {
  const map: Record<string, number> = {
    PENDING: 0,
    PAID: 1,
    PROCESSING: 2,
    PACKED: 2,
    SHIPPED: 3,
    DELIVERED: 4,
    COMPLETED: 4,
    CANCELLED: 0,
  }
  return map[status] ?? 0
}

function badgeFromStatus(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'Pending',
    PAID: 'Confirmed',
    PROCESSING: 'Processing',
    PACKED: 'Packed',
    SHIPPED: 'Shipped',
    DELIVERED: 'Delivered',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
  }
  return map[status] ?? status
}

const TINTS = ['slate', 'green', 'blue', 'gold', 'violet', 'rose', 'teal']

export function useOrdersStore() {
  async function fetchOrders() {
    try {
      const { data } = await api.get('/orders/me')
      const raw = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])
      orders.value = raw.map((o: any) => {
        const item = o.items?.[0] ?? {}
        const product = item.product ?? {}
        const image = product.images?.[0]?.url
        const tint = TINTS[(o.orderNumber ?? '').charCodeAt(0) % TINTS.length] ?? 'slate'
        const status = o.status ?? 'PENDING'
        const amount = Number(o.totalAmount ?? 0)
        return {
          id: o.orderNumber ?? o.id,
          item: item.name ?? 'Order item',
          icon: image ? 'image' : 'box',
          tint,
          amount,
          store: 'KINTA Store',
          badge: badgeFromStatus(status),
          date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '',
          stage: stageFromStatus(status),
          image,
          productId: product.id ?? undefined,
        }
      })
      loaded.value = true
    } catch {
      loaded.value = true
    }
  }

  function addOrder(o: BuyerOrder) {
    if (!orders.value.find(x => x.id === o.id)) {
      orders.value.unshift(o)
    }
  }

  return { orders, loaded, fetchOrders, addOrder }
}