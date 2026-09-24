<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import PageHead from '@/components/PageHead.vue'
import {
  sourcingService, elimConfigured, sourcingErrorMessage,
  type SourcingPlatform, type SourcingProduct, type SourcingSort,
} from '@/services/sourcing'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

// 1 CNY ≈ 2.05 GHS — override with VITE_CNY_TO_GHS
const CNY_TO_GHS = Number(import.meta.env.VITE_CNY_TO_GHS) || 2.05
function cnyToGhs(cny: number) { return fmt.value(+(cny * CNY_TO_GHS).toFixed(2)) }
function fmtCny(n: number)      { return `¥${n.toLocaleString()}` }

// ── Display model (shared by live API results and the demo catalogue) ────────
type Platform = '1688' | 'Taobao'
interface Product {
  id: string
  name: string            // English / translated title
  nameCn?: string         // original Chinese title (live results only)
  category: string
  platform: Platform
  supplier: string
  supplierCity: string
  cnyPrice: number        // unit price in CNY
  moq: number             // minimum order quantity
  rating: number
  reviews: number
  shipDays: string        // e.g. "15-25 days"
  icon: string
  tint: string
  tags: string[]
  verified: boolean
  tradeAssurance: boolean
  image?: string          // live product photo (1688 / Taobao CDN)
  link?: string           // live listing link
  live?: boolean
}

// ── Demo catalogue — shown when no sourcing API key is configured ───────────
const demoCatalogue: Product[] = [
  // ── 1688 (B2B / factory) ──────────────────────────────────────────────────
  { id: 'c01', name: 'Wireless Bluetooth Earbuds Pro TWS', category: 'Electronics', platform: '1688', supplier: 'Shenzhen SoundTech Factory', supplierCity: 'Shenzhen', cnyPrice: 28.5, moq: 100, rating: 4.7, reviews: 2840, shipDays: '18–25 days', icon: 'zap', tint: 'blue', tags: ['Bluetooth 5.3','ANC','30h battery'], verified: true, tradeAssurance: true },
  { id: 'c02', name: 'Ankara Print Fabric Roll (per metre)', category: 'Fashion', platform: '1688', supplier: 'Guangzhou Textile Co.', supplierCity: 'Guangzhou', cnyPrice: 12.8, moq: 50, rating: 4.5, reviews: 1205, shipDays: '15–20 days', icon: 'tag', tint: 'rose', tags: ['100% cotton','6 yards/roll','Wax print'], verified: true, tradeAssurance: false },
  { id: 'c03', name: 'LED Desk Lamp USB Rechargeable', category: 'Home & Living', platform: '1688', supplier: 'Ningbo Lumex Manufacturing', supplierCity: 'Ningbo', cnyPrice: 18.0, moq: 200, rating: 4.6, reviews: 3120, shipDays: '20–28 days', icon: 'flame', tint: 'gold', tags: ['3 colour modes','Touch control','USB-C'], verified: true, tradeAssurance: true },
  { id: 'c04', name: 'Shea Butter Raw Organic 500g', category: 'Beauty', platform: '1688', supplier: 'Yiwu Natural Cosmetics', supplierCity: 'Yiwu', cnyPrice: 9.5, moq: 500, rating: 4.4, reviews: 876, shipDays: '15–22 days', icon: 'gift', tint: 'violet', tags: ['Unrefined','USDA certified','Bulk pack'], verified: false, tradeAssurance: true },
  { id: 'c05', name: 'Smartwatch Fitness Band X12', category: 'Electronics', platform: '1688', supplier: 'Dongguan WearTech Co.', supplierCity: 'Dongguan', cnyPrice: 45.0, moq: 50, rating: 4.8, reviews: 4350, shipDays: '18–25 days', icon: 'clock', tint: 'teal', tags: ['Heart rate','GPS','IP68 waterproof'], verified: true, tradeAssurance: true },
  { id: 'c06', name: 'Portable Solar Power Bank 20000mAh', category: 'Electronics', platform: '1688', supplier: 'Shenzhen PowerGo Factory', supplierCity: 'Shenzhen', cnyPrice: 38.0, moq: 100, rating: 4.6, reviews: 2210, shipDays: '20–28 days', icon: 'zap', tint: 'green', tags: ['Dual USB','Solar panel','LED torch'], verified: true, tradeAssurance: true },
  { id: 'c07', name: 'Kids School Backpack Waterproof', category: 'Kids', platform: '1688', supplier: 'Xiamen Bags Manufacturing', supplierCity: 'Xiamen', cnyPrice: 22.0, moq: 100, rating: 4.5, reviews: 1890, shipDays: '16–22 days', icon: 'bag', tint: 'blue', tags: ['USB charging port','Reflective strip','Orthopedic back'], verified: true, tradeAssurance: false },
  { id: 'c08', name: 'Non-stick Ceramic Cookware Set 5pc', category: 'Home & Living', platform: '1688', supplier: 'Zhongshan Kitchenware Co.', supplierCity: 'Zhongshan', cnyPrice: 85.0, moq: 50, rating: 4.7, reviews: 3450, shipDays: '22–30 days', icon: 'flame', tint: 'rose', tags: ['PFOA-free','Induction compatible','Gift box'], verified: true, tradeAssurance: true },
  { id: 'c09', name: 'Hair Clippers Professional Cordless', category: 'Beauty', platform: '1688', supplier: 'Foshan Grooming Tools Factory', supplierCity: 'Foshan', cnyPrice: 32.0, moq: 100, rating: 4.6, reviews: 2100, shipDays: '18–24 days', icon: 'sparkles', tint: 'slate', tags: ['Self-sharpening','4h battery','Travel case'], verified: true, tradeAssurance: true },
  { id: 'c10', name: 'Men\'s Polo T-Shirts (pack of 3)', category: 'Fashion', platform: '1688', supplier: 'Guangzhou Garment Factory', supplierCity: 'Guangzhou', cnyPrice: 35.0, moq: 60, rating: 4.3, reviews: 980, shipDays: '14–20 days', icon: 'tag', tint: 'blue', tags: ['Cotton blend','OEM logo','S–3XL sizes'], verified: false, tradeAssurance: false },

  // ── Taobao (B2C / smaller MOQ) ────────────────────────────────────────────
  { id: 't01', name: 'Wireless Earbuds Noise Cancelling', category: 'Electronics', platform: 'Taobao', supplier: 'TechStyle Store', supplierCity: 'Shenzhen', cnyPrice: 58.0, moq: 1, rating: 4.8, reviews: 12450, shipDays: '10–15 days', icon: 'zap', tint: 'blue', tags: ['ANC','30h total','IPX5'], verified: true, tradeAssurance: false },
  { id: 't02', name: 'Organic Shea Butter Cream 250ml', category: 'Beauty', platform: 'Taobao', supplier: 'Natural Beauty Official', supplierCity: 'Yiwu', cnyPrice: 24.0, moq: 3, rating: 4.9, reviews: 5620, shipDays: '8–14 days', icon: 'gift', tint: 'violet', tags: ['Moisturising','Vitamin E','No parabens'], verified: true, tradeAssurance: true },
  { id: 't03', name: 'Ankara Dashiki Dress Women\'s', category: 'Fashion', platform: 'Taobao', supplier: 'AfroStyle Boutique', supplierCity: 'Guangzhou', cnyPrice: 95.0, moq: 1, rating: 4.7, reviews: 3870, shipDays: '9–13 days', icon: 'tag', tint: 'rose', tags: ['Plus sizes avail.','Free alteration','Express ship'], verified: true, tradeAssurance: true },
  { id: 't04', name: 'Portable Blender 500ml USB', category: 'Home & Living', platform: 'Taobao', supplier: 'HomeKit Official Store', supplierCity: 'Ningbo', cnyPrice: 42.0, moq: 1, rating: 4.6, reviews: 8900, shipDays: '10–15 days', icon: 'flame', tint: 'green', tags: ['6 blades','USB-C','BPA-free'], verified: true, tradeAssurance: false },
  { id: 't05', name: 'Smart LED Bulb RGB WiFi (4 pack)', category: 'Home & Living', platform: 'Taobao', supplier: 'SmartHome Hub', supplierCity: 'Zhongshan', cnyPrice: 68.0, moq: 1, rating: 4.5, reviews: 6730, shipDays: '10–16 days', icon: 'sparkles', tint: 'gold', tags: ['App control','Alexa compatible','16M colours'], verified: true, tradeAssurance: true },
  { id: 't06', name: 'Waist Trainer Neoprene Women', category: 'Fashion', platform: 'Taobao', supplier: 'FitBody Store', supplierCity: 'Guangzhou', cnyPrice: 38.0, moq: 2, rating: 4.7, reviews: 9450, shipDays: '9–14 days', icon: 'heart', tint: 'rose', tags: ['Sizes XS–5XL','Velcro closure','Sauna effect'], verified: false, tradeAssurance: true },
  { id: 't07', name: 'Mini Facial Steamer Nano', category: 'Beauty', platform: 'Taobao', supplier: 'GlowSkin Official', supplierCity: 'Yiwu', cnyPrice: 52.0, moq: 1, rating: 4.8, reviews: 14200, shipDays: '8–13 days', icon: 'sparkles', tint: 'teal', tags: ['30min steam','Portable','USB powered'], verified: true, tradeAssurance: false },
  { id: 't08', name: 'Children\'s Art Kit 208 pieces', category: 'Kids', platform: 'Taobao', supplier: 'LittleGenius Store', supplierCity: 'Yiwu', cnyPrice: 78.0, moq: 1, rating: 4.9, reviews: 7820, shipDays: '11–16 days', icon: 'gift', tint: 'blue', tags: ['208 pcs','Non-toxic','Carry case'], verified: true, tradeAssurance: true },
  { id: 't09', name: 'Men Casual Sneakers Breathable', category: 'Fashion', platform: 'Taobao', supplier: 'UrbanStep Footwear', supplierCity: 'Wenzhou', cnyPrice: 120.0, moq: 1, rating: 4.6, reviews: 11300, shipDays: '10–15 days', icon: 'tag', tint: 'slate', tags: ['Sizes 39–46','Mesh upper','Memory foam insole'], verified: true, tradeAssurance: false },
  { id: 't10', name: 'Digital Kitchen Scale 5kg', category: 'Home & Living', platform: 'Taobao', supplier: 'Precision Kitchen Co.', supplierCity: 'Ningbo', cnyPrice: 28.0, moq: 2, rating: 4.7, reviews: 4560, shipDays: '9–14 days', icon: 'receipt', tint: 'teal', tags: ['0.1g precision','Tare function','Backlit LCD'], verified: false, tradeAssurance: true },
]

// ── Popular sourcing keywords (also used to filter the demo catalogue) ──────
const quickSearches = [
  { label: 'Wireless earbuds', q: 'wireless earbuds' },
  { label: 'Phone accessories', q: 'phone' },
  { label: 'Ankara fabric',     q: 'ankara' },
  { label: 'Shea butter',       q: 'shea butter' },
  { label: 'Smartwatch',        q: 'smartwatch' },
  { label: 'Solar power bank',  q: 'solar power' },
  { label: 'Hair clippers',     q: 'hair clippers' },
  { label: 'Kids backpack',     q: 'backpack' },
  { label: 'Kitchen',           q: 'kitchen' },
]
const categories = ['All', ...quickSearches.map(s => s.label)]
const PLATFORM_TABS = ['All', '1688', 'Taobao'] as const

const searchQ    = ref(elimConfigured ? quickSearches[0].q : '')
const activeTab  = ref<typeof PLATFORM_TABS[number]>('All')
const activeCat  = ref(elimConfigured ? quickSearches[0].label : 'All')
type SortKey = 'rating' | 'price_asc' | 'price_desc' | 'sales' | 'moq'
const sortBy     = ref<SortKey>('rating')

// ── Live sourcing state ──────────────────────────────────────────────────────
const source   = ref<'live' | 'demo'>(elimConfigured ? 'live' : 'demo')
const products = ref<Product[]>([])
const loading  = ref(false)
const error    = ref('')
const page     = ref(1)
const hasMore  = ref(false)
const PAGE_SIZE = 20
let reqToken = 0
let debounceTimer: ReturnType<typeof setTimeout> | undefined

/** 1688 API platform key for a UI tab. */
function apiPlatform(tab: typeof PLATFORM_TABS[number]): SourcingPlatform {
  return tab === '1688' ? 'alibaba' : 'taobao'
}

/** Map the UI sort selector onto the API sort enum (undefined = relevance). */
const apiSort = computed<SourcingSort | undefined>(() => {
  switch (sortBy.value) {
    case 'price_asc':  return 'PRICE_ASC'
    case 'price_desc': return 'PRICE_DESC'
    case 'sales':      return 'SALE_QTY_DESC'
    default:           return undefined
  }
})

/** Keyword → icon/tint, so live listings still get a sensible fallback tile. */
const VISUAL_RULES: Array<[RegExp, string, string]> = [
  [/earbud|headphone|headset|speaker|audio|蓝牙|耳机/i,        'zap',      'blue'],
  [/watch|wristband|手表|表带/i,                                 'clock',    'teal'],
  [/fabric|textile|dress|shirt|cloth|wear|裤|衣|裙|布|帽/i,     'tag',      'rose'],
  [/cream|lotion|cosmetic|beauty|skin|soap|护肤|面膜|口红/i,     'sparkles', 'violet'],
  [/kitchen|cook|pan|pot|锅|厨|水杯/i,                           'flame',    'gold'],
  [/bag|backpack|luggage|箱|包/i,                                'bag',      'slate'],
  [/phone|case|charger|cable|手机|数据线|充电/i,                 'copy',     'green'],
  [/toy|kid|child|baby|玩具|儿童|婴/i,                           'gift',     'blue'],
  [/light|lamp|led|bulb|灯/i,                                    'sparkles', 'gold'],
  [/shoe|sneaker|boot|sandal|鞋/i,                               'box',      'slate'],
]
function guessVisual(title: string) {
  for (const [re, icon, tint] of VISUAL_RULES) if (re.test(title)) return { icon, tint }
  return { icon: 'box', tint: 'slate' }
}

/** Normalise a live 1688 / Taobao listing into the display model. */
function mapLive(p: SourcingProduct): Product {
  const is1688 = p.platform === 'alibaba'
  const title  = p.titleEn || p.title
  const v      = guessVisual(title)
  const tokens = [
    ...p.tags,
    ...(p.couponPrice ? [`Coupon ¥${p.couponPrice}`] : []),
    ...(p.sellerType === 'factory' ? ['Factory direct'] : []),
  ]
  return {
    id: p.id,
    name: title,
    nameCn: p.title,
    category: 'China',
    platform: is1688 ? '1688' : 'Taobao',
    supplier: p.sellerName || (is1688 ? '1688 supplier' : 'Taobao seller'),
    supplierCity: p.shippingOrigin || 'China',
    cnyPrice: p.cnyPrice ?? 0,
    moq: p.moq ?? 1,
    rating: Number(p.rating) || 0,
    reviews: p.salesVolume ?? p.quantity ?? 0,
    shipDays: is1688 ? '18–28 days' : '10–16 days',
    icon: v.icon,
    tint: v.tint,
    tags: Array.from(new Set(tokens)).slice(0, 3),
    verified: p.verified,
    tradeAssurance: p.verified,
    image: p.imgUrl || undefined,
    link: p.link || undefined,
    live: true,
  }
}

/** Alternate 1688 and Taobao items so the "All" grid stays balanced. */
function interleave(lists: SourcingProduct[][]): SourcingProduct[] {
  const out: SourcingProduct[] = []
  const max = Math.max(0, ...lists.map(l => l.length))
  for (let i = 0; i < max; i++) for (const l of lists) if (l[i]) out.push(l[i])
  return out
}

const filtered = computed(() => {
  // Live results are already filtered + sorted by the API.
  if (source.value === 'live') return products.value

  let list = demoCatalogue
  if (activeTab.value !== 'All') list = list.filter(p => p.platform === activeTab.value)
  const q = searchQ.value.trim().toLowerCase()
  if (q) {
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.supplier.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    )
  }
  list = [...list]
  if (sortBy.value === 'price_asc')  list.sort((a, b) => a.cnyPrice - b.cnyPrice)
  if (sortBy.value === 'price_desc') list.sort((a, b) => b.cnyPrice - a.cnyPrice)
  if (sortBy.value === 'moq')        list.sort((a, b) => a.moq - b.moq)
  if (sortBy.value === 'sales')      list.sort((a, b) => b.reviews - a.reviews)
  if (sortBy.value === 'rating')     list.sort((a, b) => b.rating - a.rating)
  return list
})

const count1688   = computed(() => (source.value === 'live' ? products.value : demoCatalogue).filter(p => p.platform === '1688').length)
const countTaobao = computed(() => (source.value === 'live' ? products.value : demoCatalogue).filter(p => p.platform === 'Taobao').length)

// ── Live keyword search (1688 + Taobao) ──────────────────────────────────────
async function runSearch(reset = true) {
  if (source.value !== 'live') return
  const q = searchQ.value.trim()
  if (!q) { products.value = []; hasMore.value = false; error.value = ''; return }

  if (reset) page.value = 1
  const token = ++reqToken
  loading.value = true
  error.value = ''

  const tabs: Array<typeof PLATFORM_TABS[number]> =
    activeTab.value === 'All' ? ['1688', 'Taobao'] : [activeTab.value]

  try {
    const results = await Promise.all(tabs.map(t => sourcingService.search({
      platform: apiPlatform(t),
      q,
      page: page.value,
      size: PAGE_SIZE,
      sort: apiSort.value,
    })))
    if (token !== reqToken) return
    const items = interleave(results.map(r => r.items)).map(mapLive)
    products.value = reset ? items : [...products.value, ...items]
    hasMore.value = results.some(r => r.items.length >= PAGE_SIZE)
  } catch (e) {
    if (token !== reqToken) return
    error.value = sourcingErrorMessage(e)
    if (reset) { products.value = []; hasMore.value = false }
  } finally {
    if (token === reqToken) loading.value = false
  }
}

function loadMore() {
  if (loading.value || !hasMore.value) return
  page.value += 1
  runSearch(false)
}

function onSearchInput() {
  if (source.value !== 'live') return
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => runSearch(true), 600)
}

function onSearchEnter() {
  if (source.value !== 'live') return
  if (debounceTimer) clearTimeout(debounceTimer)
  runSearch(true)
}

function setTab(t: typeof PLATFORM_TABS[number]) {
  activeTab.value = t
  if (source.value === 'live') runSearch(true)
}

function setSort() {
  if (source.value !== 'live') return
  if (imageHandle.value) runImageSearch(true)
  else runSearch(true)
}

function onSortChange(e: Event) {
  sortBy.value = (e.target as HTMLSelectElement).value as SortKey
  setSort()
}

function onImagePlatformChange(e: Event) {
  imagePlatform.value = (e.target as HTMLSelectElement).value as Platform
  if (imageHandle.value) runImageSearch(true)
}

/** Popular-keyword pills. */
function pickQuick(label: string) {
  activeCat.value = label
  searchQ.value = label === 'All' ? '' : (quickSearches.find(s => s.label === label)?.q ?? '')
  if (source.value !== 'live') return
  if (debounceTimer) clearTimeout(debounceTimer)
  if (!searchQ.value) { products.value = []; hasMore.value = false; return }
  runSearch(true)
}

// ── Image search: upload a photo → visually similar 1688 / Taobao listings ──
const fileInput     = ref<HTMLInputElement | null>(null)
const imageBusy     = ref(false)
const imageName     = ref('')
const imagePreview  = ref('')
const imageHandle   = ref('')
const imagePlatform = ref<Platform>('1688')

function triggerImagePick() { fileInput.value?.click() }

async function onImagePicked(e: Event) {
  const input = e.target as HTMLInputElement
  const file  = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) { error.value = 'Please choose an image file (JPEG, PNG or WebP).'; return }
  if (file.size > 10 * 1024 * 1024)    { error.value = 'Image must be 10 MB or smaller.'; return }

  imageName.value    = file.name
  imagePreview.value = URL.createObjectURL(file)
  imageBusy.value    = true
  error.value        = ''
  try {
    imageHandle.value = await sourcingService.uploadImage(file, apiPlatform(imagePlatform.value))
    await runImageSearch(true)
  } catch (err) {
    imageHandle.value = ''
    error.value = sourcingErrorMessage(err)
  } finally {
    imageBusy.value = false
  }
}

async function runImageSearch(reset = true) {
  if (source.value !== 'live' || !imageHandle.value) return
  if (reset) page.value = 1
  const token = ++reqToken
  loading.value = true
  error.value   = ''
  try {
    const res = await sourcingService.searchByImage({
      platform: apiPlatform(imagePlatform.value),
      imageHandle: imageHandle.value,
      page: page.value,
      size: PAGE_SIZE,
      sort: apiSort.value,
    })
    if (token !== reqToken) return
    const items = res.items.map(mapLive)
    products.value = reset ? items : [...products.value, ...items]
    hasMore.value = res.items.length >= PAGE_SIZE
  } catch (err) {
    if (token !== reqToken) return
    error.value = sourcingErrorMessage(err)
  } finally {
    if (token === reqToken) loading.value = false
  }
}

function clearImageSearch() {
  if (debounceTimer) clearTimeout(debounceTimer)
  imageHandle.value  = ''
  imageName.value    = ''
  imagePreview.value = ''
  if (fileInput.value) fileInput.value.value = ''
  if (searchQ.value.trim()) runSearch(true)
  else { products.value = []; hasMore.value = false; error.value = '' }
}

/** Open the live listing on 1688 / Taobao (falls back to a Taobao search). */
function openListing(p: Product) {
  const url = p.link || `https://s.taobao.com/search?q=${encodeURIComponent(p.name)}`
  window.open(url, '_blank', 'noopener')
}

// ── Landed-cost maths ────────────────────────────────────────────────────────
/** Labels the engagement number shown next to the rating. */
function metricLabel(p: Product) {
  if (!p.live) return 'reviews'
  return p.platform === 'Taobao' ? 'in stock' : 'sold'
}

/** Landed cost per unit: 20% import duty on product cost + ~1.2 GHS/unit sea freight. */
function landedUnit(p: Product) { return p.cnyPrice * CNY_TO_GHS * 1.2 + 1.2 }

/** Gross margin if the item is resold at 2.2× the product cost. */
function marginPct(p: Product) {
  const resale = p.cnyPrice * CNY_TO_GHS * 2.2
  if (resale <= 0) return 0
  return Math.round((resale - landedUnit(p)) / resale * 100)
}

// Load the first batch of live Chinese prices on mount
onMounted(() => {
  if (source.value === 'live') runSearch(true)
})

// ── Sample request modal ─────────────────────────────────────────────────────
const sampleProduct = ref<Product | null>(null)
const sampleForm    = ref({ qty: '1', notes: '' })
const sampleDone    = ref(false)
const sampleBusy    = ref(false)

function openSample(p: Product) {
  sampleProduct.value = p
  sampleForm.value    = { qty: '1', notes: '' }
  sampleDone.value    = false
}
function closeSample() { sampleProduct.value = null }

async function submitSample() {
  sampleBusy.value = true
  await new Promise(r => setTimeout(r, 1000))
  sampleBusy.value = false
  sampleDone.value = true
}

// ── Supplier detail drawer ───────────────────────────────────────────────────
const detailProduct = ref<Product | null>(null)
function openDetail(p: Product) { detailProduct.value = p }
function closeDetail()          { detailProduct.value = null }

function contactSupplier(p: Product) {
  window.open(`https://wa.me/?text=Hi! I found your product "${p.name}" on KINTA Sourcing and I'm interested in placing an order. MOQ: ${p.moq} units. Please share your best price and lead time.`, '_blank')
}

// Stars helper
function stars(n: number) { return Array.from({ length: 5 }, (_, i) => i + 1 <= Math.round(n)) }
</script>

<template>
  <div class="view-anim">
    <PageHead title="Sourcing from China" sub="Browse products from 1688 and Taobao — source direct, sell on KINTA" />

    <!-- ── Platform KPI row ─────────────────────────────────────────────────── -->
    <div class="src-platform-row">
      <div class="src-platform-card src-1688">
        <div class="src-pf-logo">1688</div>
        <div>
          <div class="src-pf-n">{{ count1688 }} {{ source === 'live' ? 'results' : 'products' }}</div>
          <div class="src-pf-sub">B2B factory wholesale · High MOQ · Low unit cost</div>
        </div>
        <div class="src-pf-tag src-pf-tag-1688">B2B</div>
      </div>
      <div class="src-platform-card src-taobao">
        <div class="src-pf-logo src-taobao-logo">淘宝</div>
        <div>
          <div class="src-pf-n">{{ countTaobao }} {{ source === 'live' ? 'results' : 'products' }}</div>
          <div class="src-pf-sub">B2C retail &amp; small batch · Low MOQ · Faster ship</div>
        </div>
        <div class="src-pf-tag src-pf-tag-taobao">B2C</div>
      </div>
      <div class="src-platform-card src-tip">
        <AppTile icon="globe" tint="gold" :size="42" :radius="12" />
        <div>
          <div class="src-pf-n">
            <span class="src-live-dot" :class="{ on: source === 'live' }" />
            {{ source === 'live' ? 'Live Chinese prices' : 'Demo catalogue' }}
          </div>
          <div class="src-pf-sub">
            1 CNY ≈ {{ CNY_TO_GHS }} GHS · live listings straight from 1688 &amp; Taobao.
          </div>
        </div>
      </div>
    </div>

    <!-- ── Search + filters ─────────────────────────────────────────────────── -->
    <div class="card card-pad" style="margin-bottom:var(--gap)">
      <div class="src-search-row">
        <div class="search" style="flex:1">
          <AppIcon name="search" :size="16" />
          <input
            v-model="searchQ"
            placeholder="Search any product in English — we translate and query 1688 + Taobao…"
            style="font-size:14px"
            @input="onSearchInput"
            @keyup.enter="onSearchEnter"
          />
        </div>

        <!-- Image search -->
        <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" style="display:none" @change="onImagePicked" />
        <select :value="imagePlatform" class="src-select" style="min-width:130px" @change="onImagePlatformChange">
          <option value="1688">Image → 1688</option>
          <option value="Taobao">Image → Taobao</option>
        </select>
        <button class="btn btn-ghost" :disabled="imageBusy || source !== 'live'" @click="triggerImagePick">
          <span v-if="imageBusy" class="bw-spin" style="border-color:rgba(0,0,0,.15);border-top-color:var(--accent)" />
          <AppIcon v-else name="image" :size="15" />
          {{ imageBusy ? 'Searching…' : 'Search by image' }}
        </button>

        <select :value="sortBy" class="src-select" @change="onSortChange">
          <option value="rating">Sort: Best match</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
          <option value="sales">Sort: Best selling</option>
          <option value="moq">Lowest MOQ first</option>
        </select>
      </div>

      <!-- Active image-search chip -->
      <div v-if="imagePreview" class="src-img-chip">
        <img :src="imagePreview" alt="reference" />
        <div>
          <div class="src-img-chip-t">Visual search · {{ imagePlatform }}</div>
          <div class="src-img-chip-s">{{ imageName }}</div>
        </div>
        <button class="icon-btn" title="Clear image search" @click="clearImageSearch"><AppIcon name="x" :size="14" /></button>
      </div>

      <div class="src-filters-row">
        <!-- Platform tabs -->
        <div class="src-seg">
          <button
            v-for="t in PLATFORM_TABS" :key="t"
            :class="['src-seg-btn', activeTab === t ? 'on' : '']"
            @click="setTab(t)"
          >
            <span v-if="t === '1688'" class="src-dot src-dot-1688" />
            <span v-else-if="t === 'Taobao'" class="src-dot src-dot-taobao" />
            {{ t }}
            <span class="src-seg-count">
              {{ t === 'All' ? count1688 + countTaobao : t === '1688' ? count1688 : countTaobao }}
            </span>
          </button>
        </div>

        <!-- Popular keyword pills -->
        <div class="src-cats">
          <button
            v-for="c in categories" :key="c"
            :class="['src-cat-pill', activeCat === c ? 'on' : '']"
            @click="pickQuick(c)"
          >{{ c }}</button>
        </div>
      </div>
    </div>

    <!-- ── Live/demo status + errors ────────────────────────────────────────── -->
    <div v-if="source === 'demo'" class="src-note">
      <AppIcon name="globe" :size="15" />
      <span>
        Showing a <strong>demo catalogue</strong>. Add <code>VITE_ELIM_API_KEY</code> to your
        <code>.env</code> to pull live 1688 &amp; Taobao listings with real Chinese prices.
      </span>
    </div>
    <div v-else-if="error" class="src-note src-note-err">
      <AppIcon name="x" :size="15" />
      <span>{{ error }}</span>
      <button
        class="btn btn-ghost btn-sm"
        style="margin-left:auto"
        @click="imageHandle ? runImageSearch(true) : runSearch(true)"
      >
        <AppIcon name="refresh" :size="13" /> Retry
      </button>
    </div>

    <!-- ── Results count ────────────────────────────────────────────────────── -->
    <div class="between" style="margin-bottom:12px;padding:0 2px">
      <div style="font-size:13.5px;color:var(--muted);font-weight:500">
        <template v-if="loading && !filtered.length">Searching China suppliers…</template>
        <template v-else>
          Showing <strong style="color:var(--ink)">{{ filtered.length }}</strong>
          {{ source === 'live' ? 'live listings' : 'products' }}
          <template v-if="searchQ && !imageHandle"> for "<em>{{ searchQ }}</em>"</template>
          <template v-if="imageHandle"> matching your image</template>
        </template>
      </div>
      <div style="display:flex;align-items:center;gap:16px;font-size:12.5px;color:var(--muted)">
        <span><span class="src-dot src-dot-1688" style="display:inline-block;margin-right:4px" />1688.com — Factory wholesale</span>
        <span><span class="src-dot src-dot-taobao" style="display:inline-block;margin-right:4px" />Taobao — Retail / small batch</span>
      </div>
    </div>

    <!-- ── Loading ──────────────────────────────────────────────────────────── -->
    <div v-if="loading && !filtered.length" class="src-loading">
      <div class="src-spin" />
      <p>Fetching live prices from 1688 &amp; Taobao…</p>
    </div>

    <!-- ── Product grid ─────────────────────────────────────────────────────── -->
    <div v-if="filtered.length" class="src-grid">
      <div
        v-for="p in filtered"
        :key="p.id"
        class="src-card"
        :class="{ 'src-card-1688': p.platform === '1688', 'src-card-taobao': p.platform === 'Taobao' }"
      >
        <!-- Platform stripe -->
        <div class="src-card-stripe" :class="p.platform === '1688' ? 'stripe-1688' : 'stripe-taobao'" />

        <!-- Thumb -->
        <div class="src-card-thumb">
          <img
            v-if="p.image"
            class="src-thumb-img"
            :src="p.image"
            :alt="p.name"
            loading="lazy"
            referrerpolicy="no-referrer"
          />
          <AppTile v-else :icon="p.icon" :tint="p.tint" :size="52" :radius="14" />
          <div class="src-platform-badge" :class="p.platform === '1688' ? 'badge-1688' : 'badge-taobao'">
            {{ p.platform }}
          </div>
        </div>

        <!-- Info -->
        <div class="src-card-body">
          <div class="src-card-name">{{ p.name }}</div>
          <div v-if="p.nameCn && p.nameCn !== p.name" class="src-card-cn">{{ p.nameCn }}</div>
          <div class="src-card-supplier">
            <AppIcon name="globe" :size="11" style="color:var(--muted-2);flex:0 0 auto" />
            {{ p.supplier }} · {{ p.supplierCity }}
            <span v-if="p.verified" class="src-verified">✓ Verified</span>
          </div>

          <!-- Tags -->
          <div class="src-tags">
            <span v-for="t in p.tags.slice(0, 3)" :key="t" class="src-tag">{{ t }}</span>
            <span v-if="p.tradeAssurance" class="src-tag src-trade-tag">🛡 Trade Assurance</span>
          </div>

          <!-- Rating -->
          <div class="src-rating">
            <span v-for="(on, i) in stars(p.rating)" :key="i">
              <AppIcon name="star" :size="11" :style="{ color: on ? '#F59E0B' : 'var(--border)' }" />
            </span>
            <span class="src-rating-val">{{ p.rating || '—' }}</span>
            <span v-if="p.reviews" class="src-rating-cnt">
              ({{ p.reviews.toLocaleString() }} {{ metricLabel(p) }})
            </span>
          </div>

          <!-- Price block -->
          <div class="src-price-block">
            <div>
              <div class="src-price-cny">{{ fmtCny(p.cnyPrice) }} <span style="font-size:11px;color:var(--muted);font-weight:500">/ unit</span></div>
              <div class="src-price-ghs">≈ {{ cnyToGhs(p.cnyPrice) }}</div>
            </div>
            <div class="src-moq-block">
              <div class="src-moq-n">{{ p.moq }}</div>
              <div class="src-moq-l">MOQ</div>
            </div>
          </div>

          <!-- Ship time -->
          <div class="src-ship">
            <AppIcon name="truck" :size="12" style="color:var(--muted-2);flex:0 0 auto" />
            {{ p.shipDays }} to Ghana · Sea freight
          </div>

          <!-- Margin hint -->
          <div class="src-margin">
            <AppIcon name="chartBar" :size="11" style="color:var(--accent);flex:0 0 auto" />
            Est. margin: <strong style="color:var(--accent)">{{ marginPct(p) }}%</strong>
            if sold at 2.2× landed cost
          </div>
        </div>

        <!-- Actions -->
        <div class="src-card-foot">
          <button v-if="p.live && p.link" class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" @click="openListing(p)">
            <AppIcon name="external" :size="14" /> Open on {{ p.platform }}
          </button>
          <button v-else class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" @click="openDetail(p)">
            <AppIcon name="eye" :size="14" /> View supplier
          </button>
          <button class="btn btn-primary btn-sm" style="flex:1;justify-content:center" @click="openSample(p)">
            <AppIcon name="send" :size="14" /> Request sample
          </button>
        </div>
      </div>
    </div>

    <!-- ── Load more (live pagination) ──────────────────────────────────────── -->
    <div v-if="source === 'live' && hasMore" style="display:flex;justify-content:center;margin-top:22px">
      <button class="btn btn-ghost" :disabled="loading" @click="loadMore">
        <span v-if="loading" class="bw-spin" style="border-color:rgba(0,0,0,.15);border-top-color:var(--accent)" />
        <AppIcon v-else name="down" :size="15" />
        {{ loading ? 'Loading…' : 'Load more listings' }}
      </button>
    </div>

    <div v-else-if="!filtered.length && !loading" class="empty" style="padding:64px 0">
      <div class="empty-icon"><AppIcon name="search" :size="28" /></div>
      <h4>No products found</h4>
      <p>Try a different search term, or search by image.</p>
    </div>

    <!-- ── Supplier detail drawer ───────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="detailProduct">
        <div class="modal-scrim" @click="closeDetail" />
        <div class="modal-wrap" style="align-items:flex-start;padding-top:5vh">
          <div class="modal-card" style="max-width:500px;max-height:88vh;overflow-y:auto">
            <div class="between" style="margin-bottom:20px">
              <h3 style="font-size:17px;font-weight:800">Supplier Details</h3>
              <button class="icon-btn" @click="closeDetail"><AppIcon name="x" /></button>
            </div>

            <!-- Product thumb + name -->
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px">
              <img v-if="detailProduct.image" class="src-detail-img" :src="detailProduct.image" :alt="detailProduct.name" referrerpolicy="no-referrer" />
              <AppTile v-else :icon="detailProduct.icon" :tint="detailProduct.tint" :size="56" :radius="14" />
              <div>
                <div style="font-weight:700;font-size:15px;color:var(--ink)">{{ detailProduct.name }}</div>
                <div v-if="detailProduct.nameCn && detailProduct.nameCn !== detailProduct.name" class="src-card-cn" style="margin-top:4px">
                  {{ detailProduct.nameCn }}
                </div>
                <div class="src-platform-badge" :class="detailProduct.platform === '1688' ? 'badge-1688' : 'badge-taobao'" style="display:inline-flex;margin-top:6px">
                  {{ detailProduct.platform }}
                </div>
              </div>
            </div>

            <!-- Supplier info rows -->
            <div class="src-detail-list">
              <div class="src-detail-row"><span>Supplier</span><strong>{{ detailProduct.supplier }}</strong></div>
              <div class="src-detail-row"><span>City</span><strong>{{ detailProduct.supplierCity }}, China</strong></div>
              <div class="src-detail-row"><span>Verified</span><strong :style="{ color: detailProduct.verified ? 'var(--accent)' : 'var(--muted)' }">{{ detailProduct.verified ? '✓ Verified supplier' : 'Not verified' }}</strong></div>
              <div class="src-detail-row"><span>Trade Assurance</span><strong :style="{ color: detailProduct.tradeAssurance ? 'var(--accent)' : 'var(--muted)' }">{{ detailProduct.tradeAssurance ? '✓ Enabled' : 'Not available' }}</strong></div>
              <div class="src-detail-row"><span>Unit price (CNY)</span><strong>{{ fmtCny(detailProduct.cnyPrice) }}</strong></div>
              <div class="src-detail-row"><span>Unit price (GHS)</span><strong>{{ cnyToGhs(detailProduct.cnyPrice) }}</strong></div>
              <div class="src-detail-row"><span>Minimum order</span><strong>{{ detailProduct.moq }} units</strong></div>
              <div class="src-detail-row"><span>Total min. cost</span><strong style="color:var(--ink)">{{ fmtCny(detailProduct.cnyPrice * detailProduct.moq) }} ({{ cnyToGhs(detailProduct.cnyPrice * detailProduct.moq) }})</strong></div>
              <div class="src-detail-row"><span>Estimated shipping</span><strong>{{ detailProduct.shipDays }}</strong></div>
              <div class="src-detail-row"><span>Seller rating</span>
                <strong style="display:flex;align-items:center;gap:4px">
                  <AppIcon name="star" :size="12" style="color:#F59E0B" />
                  {{ detailProduct.rating || '—' }} · {{ detailProduct.reviews.toLocaleString() }} {{ metricLabel(detailProduct) }}
                </strong>
              </div>
              <div v-if="detailProduct.link" class="src-detail-row">
                <span>Listing</span>
                <button class="btn btn-ghost btn-xs" @click="openListing(detailProduct)">
                  <AppIcon name="external" :size="12" /> Open on {{ detailProduct.platform }}
                </button>
              </div>
            </div>

            <!-- Tags -->
            <div style="margin:16px 0 8px;font-size:12.5px;font-weight:600;color:var(--muted)">Product highlights</div>
            <div class="src-tags" style="flex-wrap:wrap">
              <span v-for="t in detailProduct.tags" :key="t" class="src-tag">{{ t }}</span>
            </div>

            <!-- Freight breakdown -->
            <div style="margin:20px 0 0;padding:14px 16px;background:var(--surface-2);border-radius:var(--r-lg);border:1px solid var(--border)">
              <div style="font-size:13px;font-weight:700;color:var(--ink);margin-bottom:10px">Estimated landed cost ({{ detailProduct.moq }} units)</div>
              <div class="src-detail-row" style="border:none;padding:4px 0"><span>Product cost</span><span>{{ cnyToGhs(detailProduct.cnyPrice * detailProduct.moq) }}</span></div>
              <div class="src-detail-row" style="border:none;padding:4px 0"><span>Sea freight (est.)</span><span>{{ fmt(detailProduct.moq * 1.2) }}</span></div>
              <div class="src-detail-row" style="border:none;padding:4px 0"><span>Import duty (~20%)</span><span>{{ fmt(detailProduct.cnyPrice * detailProduct.moq * CNY_TO_GHS * 0.2) }}</span></div>
              <div class="src-detail-row" style="border:none;padding:4px 0;font-weight:700;color:var(--ink)"><span>Total landed</span><span>{{ fmt(detailProduct.moq * landedUnit(detailProduct)) }}</span></div>
              <div class="src-detail-row" style="border:none;padding:4px 0"><span>Landed per unit</span><span>{{ fmt(landedUnit(detailProduct)) }}</span></div>
              <div class="src-detail-row" style="border:none;padding:4px 0">
                <span>Margin @ 2.2× resale</span>
                <strong style="color:var(--accent)">{{ marginPct(detailProduct) }}%</strong>
              </div>
            </div>

            <div style="display:flex;gap:10px;margin-top:20px">
              <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="openSample(detailProduct); closeDetail()">
                <AppIcon name="send" :size="14" /> Request sample
              </button>
              <button class="btn btn-primary" style="flex:1;justify-content:center" @click="contactSupplier(detailProduct)">
                <AppIcon name="whatsapp" :size="14" /> Contact supplier
              </button>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Sample request modal ─────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="sampleProduct">
        <div class="modal-scrim" @click="closeSample" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:420px">
            <!-- Done state -->
            <template v-if="sampleDone">
              <div style="text-align:center;padding:16px 4px">
                <AppTile icon="check" tint="green" :size="64" :radius="18" style="margin:0 auto 18px" />
                <h3 style="font-size:20px;font-weight:800;margin:0 0 10px">Sample Request Sent!</h3>
                <p style="font-size:13.5px;color:var(--muted);line-height:1.6;margin:0 0 24px">
                  Your sample request for <strong>{{ sampleProduct.name }}</strong> has been forwarded to <strong>{{ sampleProduct.supplier }}</strong>. Expect a response within 24–48 hours.
                </p>
                <button class="btn btn-primary" style="width:100%;justify-content:center" @click="closeSample">Done</button>
              </div>
            </template>

            <!-- Form state -->
            <template v-else>
              <div class="between" style="margin-bottom:20px">
                <h3 style="font-size:17px;font-weight:800">Request a Sample</h3>
                <button class="icon-btn" @click="closeSample"><AppIcon name="x" /></button>
              </div>

              <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--surface-2);border-radius:var(--r-lg);border:1px solid var(--border);margin-bottom:20px">
                <AppTile :icon="sampleProduct.icon" :tint="sampleProduct.tint" :size="44" :radius="12" />
                <div>
                  <div style="font-size:13.5px;font-weight:700;color:var(--ink)">{{ sampleProduct.name }}</div>
                  <div style="font-size:12px;color:var(--muted);margin-top:2px">{{ sampleProduct.supplier }}</div>
                </div>
              </div>

              <div class="bw-modal-field">
                <label>Sample quantity</label>
                <input v-model="sampleForm.qty" type="number" min="1" max="10" placeholder="e.g. 2" />
              </div>

              <div class="bw-modal-field" style="margin-top:12px">
                <label>Notes to supplier (optional)</label>
                <textarea v-model="sampleForm.notes" rows="3" placeholder="Specify colour, size, custom logo, etc." style="resize:vertical" />
              </div>

              <div style="padding:12px 14px;background:#fef9c3;border:1px solid #fde68a;border-radius:var(--r-lg);font-size:12.5px;color:#92400e;margin:14px 0 20px;line-height:1.55">
                <strong>Sample cost:</strong> {{ fmtCny(sampleProduct.cnyPrice) }} × {{ sampleForm.qty || 1 }} + shipping (~¥80–120). KINTA agent will confirm exact cost before purchase.
              </div>

              <button
                class="btn btn-primary"
                style="width:100%;justify-content:center"
                :disabled="sampleBusy"
                @click="submitSample"
              >
                <span v-if="sampleBusy" class="bw-spin" />
                <AppIcon v-else name="send" :size="14" />
                {{ sampleBusy ? 'Sending…' : 'Send sample request' }}
              </button>
            </template>
          </div>
        </div>
      </template>
    </Teleport>

  </div>
</template>

<style scoped>
/* ── Platform KPI row ────────────────────────────────────────────────────────── */
.src-platform-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: var(--gap);
  margin-bottom: var(--gap);
}
.src-platform-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  border-radius: var(--r-xl);
  border: 1.5px solid var(--border);
  background: var(--surface);
}
.src-1688  { border-left: 4px solid #e65a00; }
.src-taobao { border-left: 4px solid #ff4700; }

.src-pf-logo {
  font-family: var(--font-head);
  font-size: 18px;
  font-weight: 900;
  color: #e65a00;
  background: #fff3ed;
  border: 2px solid #e65a00;
  border-radius: 8px;
  padding: 4px 9px;
  flex: 0 0 auto;
  letter-spacing: -.02em;
}
.src-taobao-logo { color: #ff4700; background: #fff0ed; border-color: #ff4700; font-size: 15px; }
.src-pf-n   { font-size: 15px; font-weight: 800; color: var(--ink); }
.src-pf-sub { font-size: 12px; color: var(--muted); margin-top: 3px; line-height: 1.4; }
.src-pf-tag { font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 6px; margin-left: auto; flex: 0 0 auto; }
.src-pf-tag-1688   { background: #fff3ed; color: #e65a00; }
.src-pf-tag-taobao { background: #fff0ed; color: #ff4700; }

/* ── Search row ──────────────────────────────────────────────────────────────── */
.src-search-row { display: flex; gap: 12px; margin-bottom: 14px; }
.src-select {
  border: 1.5px solid var(--border);
  border-radius: var(--r);
  padding: 0 14px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  background: var(--surface);
  cursor: pointer;
  min-width: 180px;
}

.src-filters-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }

/* Platform segment */
.src-seg { display: flex; gap: 0; border: 1.5px solid var(--border); border-radius: var(--r); overflow: hidden; }
.src-seg-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 14px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface);
  border: none;
  cursor: pointer;
  font-family: inherit;
  transition: all .15s;
  border-right: 1px solid var(--border);
}
.src-seg-btn:last-child { border-right: none; }
.src-seg-btn.on { background: var(--ink); color: #fff; }
.src-seg-count { font-size: 11px; background: rgba(255,255,255,.15); padding: 1px 5px; border-radius: 4px; }
.src-seg-btn:not(.on) .src-seg-count { background: var(--border); color: var(--muted); }

.src-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.src-dot-1688   { background: #e65a00; }
.src-dot-taobao { background: #ff4700; }

/* Category pills */
.src-cats { display: flex; gap: 6px; flex-wrap: wrap; }
.src-cat-pill {
  padding: 6px 14px;
  border-radius: 20px;
  border: 1.5px solid var(--border);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface);
  cursor: pointer;
  transition: all .15s;
  font-family: inherit;
}
.src-cat-pill.on { background: var(--accent); color: #fff; border-color: var(--accent); }
.src-cat-pill:hover:not(.on) { border-color: var(--ink-2); color: var(--ink); }

/* ── Product grid ────────────────────────────────────────────────────────────── */
.src-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--gap);
}

.src-card {
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: var(--r-xl);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: box-shadow .18s, transform .18s;
  position: relative;
}
.src-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
.src-card-1688   { border-top: 3px solid #e65a00; }
.src-card-taobao { border-top: 3px solid #ff4700; }

.src-card-stripe { position: absolute; top: 0; left: 0; right: 0; height: 3px; }
.stripe-1688   { background: linear-gradient(90deg, #e65a00, #f97316); }
.stripe-taobao { background: linear-gradient(90deg, #ff4700, #fb923c); }

.src-card-thumb {
  position: relative;
  padding: 20px 20px 14px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border-3);
  display: flex;
  align-items: center;
  gap: 14px;
}

.src-platform-badge {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 800;
  padding: 3px 9px;
  border-radius: 6px;
  letter-spacing: .02em;
}
.badge-1688   { background: #fff3ed; color: #e65a00; border: 1px solid #fdc8a0; }
.badge-taobao { background: #fff0ed; color: #ff4700; border: 1px solid #fdb99a; }

.src-card-body { padding: 14px 16px; flex: 1; display: flex; flex-direction: column; gap: 8px; }

.src-card-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.src-card-supplier {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
}
.src-verified {
  color: var(--accent);
  font-weight: 700;
  font-size: 11px;
  background: var(--green-50);
  padding: 1px 6px;
  border-radius: 5px;
}

.src-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.src-tag {
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 5px;
}
.src-trade-tag { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }

.src-rating { display: flex; align-items: center; gap: 2px; }
.src-rating-val { font-size: 12.5px; font-weight: 700; color: var(--ink); margin-left: 4px; }
.src-rating-cnt { font-size: 12px; color: var(--muted-2); margin-left: 2px; }

.src-price-block {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: var(--surface-2);
  border-radius: var(--r);
  border: 1px solid var(--border-3);
  margin: 2px 0;
}
.src-price-cny { font-family: var(--font-head); font-size: 18px; font-weight: 900; color: var(--ink); }
.src-price-ghs { font-size: 12px; color: var(--muted); font-weight: 500; margin-top: 2px; }
.src-moq-block { text-align: center; }
.src-moq-n { font-family: var(--font-head); font-size: 18px; font-weight: 900; color: var(--ink); }
.src-moq-l { font-size: 11px; color: var(--muted); font-weight: 600; margin-top: 1px; }

.src-ship {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
}
.src-margin {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
}

.src-card-foot {
  display: flex;
  gap: 8px;
  padding: 12px 14px;
  border-top: 1px solid var(--border-3);
  background: var(--surface-2);
}

/* ── Supplier detail ─────────────────────────────────────────────────────────── */
.src-detail-list { display: flex; flex-direction: column; border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; }
.src-detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 16px;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
  gap: 12px;
}
.src-detail-row:last-child { border-bottom: none; }
.src-detail-row span:first-child { color: var(--muted); font-weight: 500; flex: 0 0 140px; }

/* ── Sample modal ────────────────────────────────────────────────────────────── */
.bw-modal-field label { display: block; font-size: 12.5px; font-weight: 600; color: var(--muted); margin-bottom: 6px; }
.bw-modal-field input,
.bw-modal-field textarea {
  width: 100%;
  border: 1.5px solid var(--border);
  border-radius: var(--r);
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14px;
  color: var(--ink);
  background: var(--surface);
  box-sizing: border-box;
  transition: border-color .15s;
}
.bw-modal-field input:focus,
.bw-modal-field textarea:focus { outline: none; border-color: var(--accent); }
.bw-spin {
  width: 16px; height: 16px; border-radius: 50%;
  border: 2.5px solid rgba(255,255,255,.3);
  border-top-color: #fff;
  animation: spin .7s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 900px) {
  .src-platform-row { grid-template-columns: 1fr; }
  .src-grid { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
  .src-search-row { flex-wrap: wrap; }
}

/* ── Live-data additions ─────────────────────────────────────────────────────── */
.src-live-dot {
  width: 8px; height: 8px; border-radius: 50%;
  display: inline-block; margin-right: 7px; vertical-align: middle;
  background: var(--muted-2);
}
.src-live-dot.on { background: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }

.src-note {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 15px;
  margin-bottom: 14px;
  border-radius: var(--r-lg);
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1e40af;
  font-size: 12.5px;
  line-height: 1.5;
}
.src-note code {
  background: rgba(30, 64, 175, .1);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 11.5px;
}
.src-note-err { border-color: #fecaca; background: #fef2f2; color: #b91c1c; }

.src-thumb-img {
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  border-radius: 14px;
  object-fit: cover;
  background: var(--surface-2);
  border: 1px solid var(--border-3);
}
.src-detail-img {
  width: 56px;
  height: 56px;
  flex: 0 0 56px;
  border-radius: 14px;
  object-fit: cover;
  background: var(--surface-2);
  border: 1px solid var(--border-3);
}

.src-card-cn {
  font-size: 11.5px;
  color: var(--muted-2);
  line-height: 1.45;
  margin-top: -2px;
}

.src-img-chip {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  margin-bottom: 14px;
  border-radius: var(--r-lg);
  border: 1px solid var(--accent-soft);
  background: var(--accent-soft);
}
.src-img-chip img {
  width: 40px; height: 40px; flex: 0 0 40px;
  border-radius: 10px; object-fit: cover;
  border: 1px solid var(--border);
  background: var(--surface);
}
.src-img-chip-t { font-size: 12.5px; font-weight: 700; color: var(--ink); }
.src-img-chip-s {
  font-size: 11.5px; color: var(--muted); margin-top: 2px;
  max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

.src-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 72px 0;
  color: var(--muted);
  font-size: 13.5px;
}
.src-spin {
  width: 34px; height: 34px; border-radius: 50%;
  border: 3px solid var(--border);
  border-top-color: var(--accent);
  animation: src-spin .7s linear infinite;
}
@keyframes src-spin { to { transform: rotate(360deg); } }
</style>
