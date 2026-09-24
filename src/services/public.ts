import axios from 'axios'

const BASE = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:3000/api/v1'
const pub = axios.create({ baseURL: BASE, timeout: 12000 })

export interface ApiProduct {
  id: string
  name: string
  basePrice: string | number
  comparePrice?: string | number | null
  currency: string
  status: string
  description?: string | null
  images: { url: string }[]
  store: { name: string; slug: string }
  rating?: number | null
  salesCount?: number
  viewCount?: number
}

export interface ApiCategory {
  id: string
  name: string
  slug: string
  imageUrl?: string | null
  _count?: { products: number }
}

export interface ApiStore {
  id: string
  name: string
  slug: string
  rating?: string | number | null
  isVerified: boolean
  status: string
  category?: { name: string } | null
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

const TINTS = ['slate', 'green', 'blue', 'gold', 'violet', 'rose', 'teal']

function nameToTint(name: string) {
  return TINTS[name.charCodeAt(0) % TINTS.length]
}

const KEYWORD_META: [string, { icon: string; tint: string }][] = [
  ['watch|clock',                { icon: 'clock', tint: 'violet' }],
  ['phone|earbuds|headphone|earbud|airpod', { icon: 'box',   tint: 'teal'   }],
  ['bag|purse|wallet|handbag',  { icon: 'bag',   tint: 'gold'   }],
  ['dress|shirt|wear|fashion|ankara|cloth', { icon: 'tag',  tint: 'rose'   }],
  ['beauty|butter|cream|shea|skincare',     { icon: 'gift', tint: 'violet' }],
  ['sneaker|shoe|sandal|boot',  { icon: 'bag',   tint: 'blue'   }],
  ['power|bank|charger|cable',  { icon: 'box',   tint: 'slate'  }],
  ['food|drink|grocery|rice|oil',           { icon: 'cart', tint: 'green'  }],
  ['sport|gym|exercise|fitness',{ icon: 'flame', tint: 'rose'   }],
  ['kids|baby|toy|children',    { icon: 'gift',  tint: 'blue'   }],
  ['laptop|computer|tablet|pc', { icon: 'box',   tint: 'blue'   }],
]

function productMeta(name: string): { icon: string; tint: string } {
  const lower = name.toLowerCase()
  for (const [pattern, meta] of KEYWORD_META) {
    if (new RegExp(pattern).test(lower)) return meta
  }
  return { icon: 'box', tint: nameToTint(name) }
}

function categoryMeta(name: string): { icon: string; tint: string } {
  const lower = name.toLowerCase()
  if (lower.includes('electron'))             return { icon: 'box',   tint: 'blue'   }
  if (lower.includes('fashion'))              return { icon: 'tag',   tint: 'rose'   }
  if (lower.includes('beauty'))               return { icon: 'gift',  tint: 'violet' }
  if (lower.includes('home'))                 return { icon: 'home',  tint: 'gold'   }
  if (lower.includes('phone') || lower.includes('mobile')) return { icon: 'box', tint: 'teal' }
  if (lower.includes('grocer') || lower.includes('food'))  return { icon: 'cart', tint: 'green' }
  if (lower.includes('sport'))                return { icon: 'flame', tint: 'rose'   }
  if (lower.includes('kid') || lower.includes('baby'))     return { icon: 'gift', tint: 'blue' }
  if (lower.includes('accessor'))             return { icon: 'bag',   tint: 'gold'   }
  return { icon: 'box', tint: nameToTint(name) }
}

function fmtSold(n?: number): string {
  if (!n) return '0'
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n)
}

export interface MappedProduct {
  id: string; name: string; store: string; price: number
  was?: number; off?: number; icon: string; tint: string
  rating: number; sold: string; image?: string; description?: string
}
export interface MappedCategory { name: string; items: number; icon: string; tint: string }
export interface MappedStore    { id: string; name: string; rating: number; tint: string; cat: string; followers: string }

export function mapProduct(p: ApiProduct): MappedProduct {
  const price = Number(p.basePrice)
  const was   = p.comparePrice ? Number(p.comparePrice) : undefined
  const off   = was && was > price ? Math.round((1 - price / was) * 100) : undefined
  const meta  = productMeta(p.name)
  const image = p.images?.[0]?.url
  return {
    id: p.id, name: p.name,
    store: p.store?.name ?? 'KINTA',
    price, was, off, image,
    icon: meta.icon, tint: meta.tint,
    rating: Number(p.rating ?? 4.5),
    sold: fmtSold(p.salesCount),
    description: p.description ?? undefined,
  }
}

export function mapCategory(c: ApiCategory): MappedCategory {
  const meta = categoryMeta(c.name)
  return { name: c.name, items: c._count?.products ?? 0, icon: meta.icon, tint: meta.tint }
}

export function mapStore(s: ApiStore): MappedStore {
  return {
    id: s.slug || s.id,
    name: s.name,
    rating: s.rating ? parseFloat(String(s.rating)) : 4.5,
    tint: nameToTint(s.name),
    cat: s.category?.name ?? 'General',
    followers: s.isVerified ? 'Verified ✓' : '',
  }
}

// ─── API calls ────────────────────────────────────────────────────────────────

export const publicService = {
  async getProducts(params: { limit?: number; search?: string } = {}): Promise<MappedProduct[]> {
    const { data } = await pub.get('/products', { params: { status: 'ACTIVE', limit: 12, ...params } })
    return ((data.data ?? []) as ApiProduct[]).map(mapProduct)
  },

  async getCategories(): Promise<MappedCategory[]> {
    const { data } = await pub.get('/products/categories')
    return ((data.data ?? []) as ApiCategory[]).map(mapCategory)
  },

  async getStores(limit = 10): Promise<MappedStore[]> {
    const { data } = await pub.get('/stores', { params: { limit } })
    return ((data.data ?? []) as ApiStore[]).map(mapStore)
  },
}
