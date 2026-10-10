import axios from 'axios'
import api from './api'

/**
 * China sourcing feed — powered by the Elim open API (https://in.elim.asia).
 *
 * Docs / key management: https://in.elim.asia/#/api-keys/list
 * Live OpenAPI reference:  https://openapi.elim.asia/api
 *
 * Auth header is `x-api-key`. CORS is open (`access-control-allow-origin: *`),
 * so the browser can call the API directly.
 */

const BASE_URL = (import.meta.env.VITE_ELIM_API_BASE_URL as string | undefined) || 'https://openapi.elim.asia'
const API_KEY  = ((import.meta.env.VITE_ELIM_API_KEY as string | undefined) || '').trim()

/** True when an API key is configured — otherwise the UI falls back to demo data. */
export const elimConfigured = API_KEY.length > 0

const elim = axios.create({
  baseURL: BASE_URL,
  timeout: 45000,
  headers: { 'Content-Type': 'application/json' },
})

elim.interceptors.request.use(cfg => {
  if (API_KEY) cfg.headers['x-api-key'] = API_KEY
  return cfg
})

/** `alibaba` is 1688.com (wholesale B2B); `taobao` is retail B2C. */
export type SourcingPlatform = 'taobao' | 'alibaba'

export type SourcingSort =
  | 'PRICE_ASC' | 'PRICE_DESC'
  | 'SALE_QTY_ASC' | 'SALE_QTY_DESC'
  | 'RETENTION_ASC' | 'RETENTION_DESC'

export type SourcingLanguage = 'vi' | 'en' | 'ru' | 'ko' | 'ja'

/** Normalised product shape shared by the Taobao and 1688 responses. */
export interface SourcingProduct {
  id: string
  platform: SourcingPlatform
  /** Original (Chinese) title. */
  title: string
  /** Machine-translated title. */
  titleEn: string
  /** Price in CNY (RMB) — i.e. the Chinese price. */
  cnyPrice: number | null
  /** Platform promotion price in CNY, when the listing carries one. */
  promotionPrice: number | null
  /** Coupon price in CNY, when the listing carries one. */
  couponPrice: number | null
  /** Minimum order quantity, when the listing exposes it. */
  moq: number | null
  /** Units still available (Taobao) — null when unknown. */
  quantity: number | null
  /** Units sold (1688) — null when unknown. */
  salesVolume: number | null
  sellerName: string | null
  sellerType: 'factory' | 'merchant' | 'seller' | null
  /** Shop rating: Taobao DSR string (e.g. "4.90") or 1688 level number. */
  rating: string | null
  /** Where the item ships from in China, e.g. "广东东莞". */
  shippingOrigin: string | null
  imgUrl: string
  link: string
  tags: string[]
  /** True when the seller is a factory / verified supplier. */
  verified: boolean
}

export interface SourcingSearchParams {
  platform: SourcingPlatform
  q: string
  page?: number
  size?: number
  sort?: SourcingSort
  lang?: SourcingLanguage
  /** Ask the API to translate the keyword into Chinese before searching. */
  keywordTranslate?: boolean
}

export interface SourcingSearchResult {
  items: SourcingProduct[]
  page: number
  size: number
  total: number | null
}

/* ── Raw upstream payloads (only the fields we consume) ─────────────────────── */

interface RawTaobaoItem {
  id: string
  title: string
  title_en?: string
  price?: number | null
  promotion_price?: number | null
  coupon_price?: number | null
  seller_type?: string | null
  seller_name?: string | null
  img_url?: string
  link?: string | null
  mi_id?: string | null
  origin_product_link?: string | null
  quantity?: number | null
  shop_dsr?: string | null
  shipping_origin?: string | null
  delivery_times?: string | null
  tags?: string[]
}

interface RawAlibabaItem {
  id: string | number
  title: string
  title_en?: string
  price?: number | null
  promotion_price?: number | null
  dropship_price?: number | null
  retail_price?: number | null
  wholesale_price?: number | null
  seller_type?: string | null
  seller_name?: string | null
  img_url?: string
  link?: string | null
  sales_volume?: number | null
  level?: number | null
  moq?: number | null
  offer_identities?: string[] | null
}

interface RawPage {
  paginate?: { current?: number; size?: number; total?: number | null }
  items?: unknown[]
}

/* ── Normalisation ─────────────────────────────────────────────────────────── */

const SELLER_TYPES = ['factory', 'merchant', 'seller'] as const

function normaliseSellerType(v: unknown): SourcingProduct['sellerType'] {
  return typeof v === 'string' && (SELLER_TYPES as readonly string[]).includes(v)
    ? (v as SourcingProduct['sellerType'])
    : null
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/** Badges on 1688 listings that indicate a trustworthy supplier. */
const BADGE_LABELS: Record<string, string> = {
  yx: 'Verified supplier',
  factory: 'Factory direct',
}

function mapAlibaba(raw: RawAlibabaItem): SourcingProduct {
  const badges = (raw.offer_identities ?? []).map(b => BADGE_LABELS[b] ?? b)
  return {
    id: `1688-${raw.id}`,
    platform: 'alibaba',
    title: raw.title ?? '',
    titleEn: raw.title_en || raw.title || '',
    cnyPrice: num(raw.price) ?? num(raw.dropship_price) ?? num(raw.wholesale_price) ?? num(raw.retail_price),
    promotionPrice: num(raw.promotion_price),
    couponPrice: null,
    moq: num(raw.moq),
    quantity: null,
    salesVolume: num(raw.sales_volume),
    sellerName: raw.seller_name ?? null,
    sellerType: normaliseSellerType(raw.seller_type),
    rating: num(raw.level) != null ? String(raw.level) : null,
    shippingOrigin: null,
    imgUrl: raw.img_url ?? '',
    link: raw.link ?? (raw.id != null ? `https://detail.1688.com/offer/${raw.id}.html` : ''),
    tags: badges,
    verified: badges.length > 0 || raw.seller_type === 'factory',
  }
}

function mapTaobao(raw: RawTaobaoItem): SourcingProduct {
  return {
    id: `tb-${raw.mi_id || raw.id}`,
    platform: 'taobao',
    title: raw.title ?? '',
    titleEn: raw.title_en || raw.title || '',
    cnyPrice: num(raw.price) ?? num(raw.coupon_price),
    promotionPrice: num(raw.promotion_price),
    couponPrice: num(raw.coupon_price),
    moq: 1,
    quantity: num(raw.quantity),
    salesVolume: null,
    sellerName: raw.seller_name ?? null,
    sellerType: normaliseSellerType(raw.seller_type),
    rating: raw.shop_dsr ?? null,
    shippingOrigin: raw.shipping_origin ?? null,
    imgUrl: raw.img_url ?? '',
    link: raw.link || raw.origin_product_link || '',
    tags: raw.tags ?? [],
    verified: raw.seller_type === 'factory',
  }
}

function mapPage(platform: SourcingPlatform, data: RawPage): SourcingSearchResult {
  const raw = data.items ?? []
  const items = platform === 'alibaba'
    ? (raw as RawAlibabaItem[]).map(mapAlibaba)
    : (raw as RawTaobaoItem[]).map(mapTaobao)
  return {
    items,
    page: data.paginate?.current ?? 1,
    size: data.paginate?.size ?? items.length,
    total: data.paginate?.total ?? null,
  }
}

/** Pull a readable message out of an Elim API error response. */
export function sourcingErrorMessage(err: unknown): string {
  const e = err as {
    response?: { data?: { message?: string | string[] }; status?: number }
    message?: string
  }
  const msg = e?.response?.data?.message
  if (Array.isArray(msg)) return msg.join(', ')
  if (typeof msg === 'string' && msg) return msg
  if (e?.response?.status === 429) return 'Rate limit reached — please wait a moment and try again.'
  if (e?.response?.status === 401) return 'Invalid or expired sourcing API key.'
  return e?.message || 'Sourcing request failed'
}

/* ── Public API ────────────────────────────────────────────────────────────── */

export const sourcingService = {
  /** Search 1688 (`alibaba`) or Taobao by keyword. `q` is required by the API. */
  async search(params: SourcingSearchParams): Promise<SourcingSearchResult> {
    const { platform, q, page = 1, size = 20, sort, lang = 'en', keywordTranslate = true } = params
    const { data } = await elim.post<RawPage>('/v2/products/search', {
      platform,
      q,
      page,
      size,
      lang,
      keywordTranslate,
      ...(sort ? { sort } : {}),
    })
    return mapPage(platform, data)
  },

  /** Upload a product photo and get back an opaque handle usable for image search. */
  async uploadImage(file: File, platform: SourcingPlatform): Promise<string> {
    const form = new FormData()
    form.append('file', file)
    form.append('platform', platform)
    const { data } = await elim.post<{ imageId?: string | null; imageHandle?: string }>(
      '/v2/products/upload-image',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    if (!data?.imageHandle) throw new Error('Image upload succeeded but no image handle was returned.')
    return data.imageHandle
  },

  /** Find visually similar products on 1688 / Taobao from an uploaded image. */
  async searchByImage(params: {
    platform: SourcingPlatform
    imageHandle: string
    page?: number
    size?: number
    sort?: SourcingSort
    lang?: SourcingLanguage
  }): Promise<SourcingSearchResult> {
    const { platform, imageHandle, page = 1, size = 20, sort, lang = 'en' } = params
    const { data } = await elim.post<RawPage>('/v2/products/search-by-image', {
      platform,
      imageHandle,
      page,
      size,
      lang,
      ...(sort ? { sort } : {}),
    })
    return mapPage(platform, data)
  },

  async myRequests() {
    const { data } = await api.get('/sourcing/me')
    return data.data
  },
  async create(payload: { imageUrl: string; description?: string }) {
    const { data } = await api.post('/sourcing', payload)
    return data.data
  },
  async get(id: string) {
    const { data } = await api.get(`/sourcing/${id}`)
    return data.data
  },
}

export default sourcingService
