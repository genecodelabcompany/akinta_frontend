<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { buyerCategories, buyerStores, buyerProducts } from '@/data/buyer'
import { TINTS } from '@/data'
import { useAuth } from '@/composables/useAuth'
import { publicService, type MappedProduct, type MappedCategory, type MappedStore } from '@/services/public'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'
import AppTile from '@/components/AppTile.vue'

const router = useRouter()
const { isAuthenticated, session } = useAuth()

const showAnn     = ref(true)
const showCart    = ref(false)
const searchQ     = ref('')
const searching   = ref(false)
const searchMode  = ref(false)

// ─── Live data (starts from static fallbacks, replaced by API on mount) ───────
const products   = ref<MappedProduct[]>(buyerProducts as unknown as MappedProduct[])
const categories = ref<MappedCategory[]>(buyerCategories)
const stores     = ref<MappedStore[]>(buyerStores)

onMounted(async () => {
  const [p, c, s] = await Promise.allSettled([
    publicService.getProducts({ limit: 12 }),
    publicService.getCategories(),
    publicService.getStores(8),
  ])
  if (p.status === 'fulfilled' && p.value.length) products.value   = p.value
  if (c.status === 'fulfilled' && c.value.length) categories.value = c.value
  if (s.status === 'fulfilled' && s.value.length) stores.value     = s.value
})

async function doSearch() {
  const q = searchQ.value.trim()
  if (!q) { clearSearch(); return }
  searching.value = true
  searchMode.value = true
  try {
    const results = await publicService.getProducts({ search: q, limit: 24 })
    products.value = results
  } finally {
    searching.value = false
  }
}

async function clearSearch() {
  searchQ.value = ''
  searchMode.value = false
  searching.value = true
  try {
    const results = await publicService.getProducts({ limit: 12 })
    if (results.length) products.value = results
    else products.value = buyerProducts as unknown as MappedProduct[]
  } finally {
    searching.value = false
  }
}

const guestCart = ref<{ id: string; name: string; price: number; qty: number }[]>([])
const cartCount = computed(() => guestCart.value.reduce((s, c) => s + c.qty, 0))

const quickTiles = [
  { name: 'Top Categories', icon: 'grid',  tint: 'green',  sub: 'All departments', route: '/buyer/categories' },
  { name: 'KINTA Mall',     icon: 'bag',   tint: 'gold',   sub: 'Official stores',  route: '/buyer/stores'    },
  { name: 'Hot Deals',      icon: 'flame', tint: 'rose',   sub: 'Limited offers',   route: '/buyer/home'      },
  { name: 'Import Goods',   icon: 'globe', tint: 'blue',   sub: 'Buy from China',   route: '/seller/sourcing' },
  { name: 'Gift Cards',     icon: 'gift',  tint: 'violet', sub: 'For everyone',     route: '/buyer/wishlist'  },
]

function goTile(tile: typeof quickTiles[0]) {
  if (isAuthenticated.value) router.push(tile.route)
  else goAuth('/login')
}

const platformStats = [
  { num: '2,847+', label: 'Active Sellers', icon: 'users'   },
  { num: 'GH₵48M', label: 'Total GMV',      icon: 'dollar'  },
  { num: '6',      label: 'Countries',      icon: 'globe'   },
  { num: '4.8★',   label: 'Avg Rating',     icon: 'star'    },
]

const howItWorks = [
  {
    step: '01', icon: 'search', title: 'Browse & Discover',
    desc: 'Explore thousands of verified products from sellers across Africa — filter by category, price, or location.',
    iconBg: '#dcfce7', iconColor: '#15803d',
  },
  {
    step: '02', icon: 'shield', title: 'Pay with Escrow',
    desc: 'Your money is held securely until you confirm delivery. Zero fraud risk, complete buyer protection.',
    iconBg: '#dbeafe', iconColor: '#1d4ed8',
  },
  {
    step: '03', icon: 'truck', title: 'Fast Delivery',
    desc: 'Real-time tracking from pickup to your doorstep. Verified riders, competitive rates, pan-African coverage.',
    iconBg: '#fef9c3', iconColor: '#92400e',
  },
]

const roleCards = [
  {
    role: 'seller', icon: 'bag', title: 'Start Selling',
    subtitle: 'Open your store in 5 minutes',
    desc: 'List products, accept escrow payments, broadcast on WhatsApp, and scale with AI tools — all in one place.',
    features: ['Zero setup fees', 'Built-in WhatsApp store', 'AI product descriptions', 'Pan-African delivery'],
    cta: 'Open free store',
    bg: 'linear-gradient(140deg, #0a3d1f 0%, #15803d 100%)',
    accentColor: '#4ade80',
  },
  {
    role: 'buyer', icon: 'cart', title: 'Shop Safely',
    subtitle: 'Thousands of verified sellers',
    desc: 'Discover products from local and international sellers. Every purchase is protected by KINTA escrow.',
    features: ['Escrow buyer protection', 'Real-time delivery tracking', 'Easy returns & refunds', '4.8★ seller ratings'],
    cta: 'Start shopping',
    bg: 'linear-gradient(140deg, #0f2d5a 0%, #1d4ed8 100%)',
    accentColor: '#93c5fd',
  },
  {
    role: 'rider', icon: 'truck', title: 'Earn Delivering',
    subtitle: 'Work on your own schedule',
    desc: 'Join our network of verified riders. Earn competitive pay, set your own hours, and grow your income weekly.',
    features: ['Flexible working hours', 'Weekly MoMo payouts', 'Free insurance cover', 'In-app route guidance'],
    cta: 'Become a rider',
    bg: 'linear-gradient(140deg, #431407 0%, #ea580c 100%)',
    accentColor: '#fdba74',
  },
]

function addToGuestCart(p: MappedProduct) {
  if (isAuthenticated.value) { router.push('/buyer/home'); return }
  const existing = guestCart.value.find(c => c.id === p.id)
  if (existing) existing.qty++
  else guestCart.value.push({ id: p.id, name: p.name, price: p.price, qty: 1 })
  showCart.value = true
}

function goAuth(path: string) { router.push(path) }

function getStarted(role: string) {
  localStorage.setItem('kinta_signup_role', role)
  router.push('/signup')
}

function userDashboard(): string {
  if (!session.value) return '/login'
  if (session.value.role === 'rider')  return '/logistics/dashboard'
  if (session.value.role === 'seller') return '/seller/dashboard'
  if (session.value.role === 'admin')  return '/admin/dashboard'
  return '/buyer/home'
}

</script>

<template>
  <div class="lp-root">

    <!-- Announcement Bar -->
    <div v-if="showAnn" class="ann-bar">
      <AppIcon name="zap" :size="13" style="color:#4ade80;flex:0 0 13px" />
      <span>KINTA now live in Nigeria &amp; Kenya — <a class="ann-link" @click="getStarted('seller')">Start selling today →</a></span>
      <button class="ann-close" @click="showAnn = false" aria-label="Close announcement">
        <AppIcon name="x" :size="14" />
      </button>
    </div>

    <!-- Sticky Navbar -->
    <header class="lp-nav">
      <div class="lp-nav-inner">
        <RouterLink to="/" class="lp-logo">
          <KintaLogo :size="34" />
        </RouterLink>

        <button class="lp-loc">
          <AppIcon name="map" :size="15" style="color:var(--accent)" />
          Accra, Ghana
          <AppIcon name="chevDown" :size="13" style="color:var(--muted-2)" />
        </button>

        <div class="lp-search">
          <AppIcon name="search" :size="16" style="color:var(--muted-2)" />
          <input
            v-model="searchQ"
            placeholder="Search products, stores, brands…"
            autocomplete="off"
            @keyup.enter="doSearch"
          />
          <button
            v-if="searchQ"
            class="lp-search-clear"
            @click="clearSearch"
            aria-label="Clear search"
          >
            <AppIcon name="x" :size="14" />
          </button>
          <button
            class="lp-search-send"
            :class="{ loading: searching }"
            :disabled="searching"
            @click="doSearch"
            aria-label="Search"
          >
            <AppIcon v-if="!searching" name="send" :size="14" />
            <span v-else class="lp-spin" />
          </button>
        </div>

        <div class="lp-nav-actions">
          <button class="icon-btn lp-cart-btn" @click="showCart = !showCart" aria-label="Cart">
            <AppIcon name="cart" :size="20" />
            <span v-if="cartCount > 0" class="lp-cart-badge">{{ cartCount }}</span>
          </button>

          <template v-if="isAuthenticated && session">
            <button class="lp-profile-btn" @click="router.push(userDashboard())">
              <img :src="session.avatar" :alt="session.name" class="lp-av" />
              <div class="lp-profile-info">
                <div class="lp-profile-name">{{ session.name }}</div>
                <div class="lp-profile-role">Go to dashboard →</div>
              </div>
            </button>
          </template>
          <template v-else>
            <button class="btn btn-ghost btn-sm" @click="goAuth('/login')">Sign in</button>
            <button class="btn btn-primary btn-sm" @click="goAuth('/signup')">Get started</button>
          </template>
        </div>
      </div>
    </header>

    <!-- Cart dropdown -->
    <Teleport to="body">
      <div
        v-if="showCart"
        class="lp-cart-drop"
        role="dialog"
        aria-label="Shopping cart"
      >
        <div class="between" style="margin-bottom:14px">
          <h3 style="font-size:15px;font-weight:700;margin:0">Cart ({{ guestCart.length }})</h3>
          <button class="icon-btn" @click="showCart = false" aria-label="Close cart">
            <AppIcon name="x" :size="16" />
          </button>
        </div>
        <div v-if="guestCart.length === 0" class="lp-cart-empty">
          <AppIcon name="cart" :size="28" style="color:var(--muted-2)" />
          <p>Your cart is empty</p>
        </div>
        <template v-else>
          <div
            v-for="c in guestCart"
            :key="c.id"
            class="lp-cart-item"
          >
            <span class="truncate" style="flex:1;font-size:13.5px">{{ c.name }}</span>
            <span style="font-weight:700;color:var(--accent);font-size:13.5px;white-space:nowrap">GH₵ {{ c.price * c.qty }}</span>
          </div>
          <div style="border-top:1px solid var(--border);margin-top:12px;padding-top:12px">
            <div class="between" style="margin-bottom:12px">
              <span style="font-size:13px;color:var(--muted);font-weight:500">Total</span>
              <span style="font-weight:800;font-size:15px;color:var(--ink)">GH₵ {{ guestCart.reduce((s,c) => s + c.price * c.qty, 0) }}</span>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center" @click="goAuth('/login')">
              <AppIcon name="lock" :size="14" /> Sign in to checkout
            </button>
          </div>
        </template>
      </div>
      <div v-if="showCart" style="position:fixed;inset:0;z-index:199" @click="showCart = false" />
    </Teleport>

    <!-- ═══ HERO SECTION ═══ -->
    <section class="lp-hero">
      <div class="lp-hero-bg" aria-hidden="true">
        <!-- Decorative orbs -->
        <div class="lp-orb lp-orb-1" />
        <div class="lp-orb lp-orb-2" />
        <div class="lp-orb lp-orb-3" />
      </div>

      <div class="lp-hero-inner">
        <!-- Left: copy -->
        <div class="lp-hero-copy">
          <div class="lp-hero-pill">
            <span class="lp-pill-dot" />
            Africa's #1 Commerce OS
          </div>
          <h1 class="lp-hero-h1">
            Trade. Pay. Deliver.<br />
            <span class="lp-hero-h1-accent">Grow Together.</span>
          </h1>
          <p class="lp-hero-sub">
            The all-in-one platform for African sellers, buyers, and logistics providers.
            Launch your store in 5 minutes. Pay safely with escrow. Deliver anywhere.
          </p>
          <div class="lp-hero-ctas">
            <button
              class="lp-cta-primary"
              @click="isAuthenticated ? router.push(userDashboard()) : getStarted('seller')"
            >
              {{ isAuthenticated ? 'Go to dashboard' : 'Start selling free' }}
              <AppIcon name="chevR" :size="17" />
            </button>
            <button class="lp-cta-ghost" @click="isAuthenticated ? router.push('/buyer/home') : goAuth('/login')">
              Explore marketplace
            </button>
          </div>
          <div class="lp-hero-trust">
            <span class="lp-trust-pill"><AppIcon name="check" :size="12" /> No setup fees</span>
            <span class="lp-trust-pill"><AppIcon name="shield" :size="12" /> Escrow protected</span>
            <span class="lp-trust-pill"><AppIcon name="truck" :size="12" /> Pan-African delivery</span>
          </div>
        </div>

        <!-- Right: floating dashboard preview -->
        <div class="lp-hero-visual" aria-hidden="true">
          <div class="lp-float-card lp-float-1">
            <div class="lp-fc-label">Today's Sales</div>
            <div class="lp-fc-value">GH₵ 12,480</div>
            <div class="lp-fc-delta">
              <AppIcon name="arrowUp" :size="13" style="color:#4ade80" />
              +18.4% from yesterday
            </div>
          </div>
          <div class="lp-float-card lp-float-2">
            <div class="center gap8">
              <div class="lp-fc-notif-ico"><AppIcon name="bell" :size="14" /></div>
              <div>
                <div class="lp-fc-notif-t1">New Order #2847</div>
                <div class="lp-fc-notif-t2">Nike Air × 2 — GH₵ 340</div>
              </div>
            </div>
          </div>
          <div class="lp-float-card lp-float-3">
            <div class="center gap8">
              <div class="lp-fc-shield"><AppIcon name="shield" :size="15" /></div>
              <div>
                <div class="lp-fc-notif-t1">Escrow Protected</div>
                <div class="lp-fc-notif-t2">GH₵ 2,840 held securely</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ PLATFORM STATS ═══ -->
    <div class="lp-stats-bar">
      <div class="lp-stats-inner">
        <div
          v-for="(s, i) in platformStats"
          :key="s.label"
          class="lp-stat-item"
        >
          <div v-if="i > 0" class="lp-stat-sep" />
          <div class="lp-stat-content">
            <div class="lp-stat-num">{{ s.num }}</div>
            <div class="lp-stat-label">{{ s.label }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ MAIN CONTENT ═══ -->
    <main class="lp-main">

      <!-- Quick Tiles -->
      <div class="qtiles" style="margin-bottom:var(--gap)">
        <button
          v-for="t in quickTiles"
          :key="t.name"
          class="qtile"
          @click="goTile(t)"
        >
          <div class="qi" :style="{ background: TINTS[t.tint][0], color: TINTS[t.tint][1] }">
            <AppIcon :name="t.icon" :size="22" />
          </div>
          <div class="qn">{{ t.name }}</div>
          <div class="qs">{{ t.sub }}</div>
        </button>
      </div>

      <!-- How KINTA Works -->
      <div class="lp-section">
        <div class="lp-section-head">
          <div class="lp-section-label">How it works</div>
          <h2 class="lp-section-title">Commerce made simple</h2>
          <p class="lp-section-sub">Three steps to buy, sell, or deliver on KINTA</p>
        </div>
        <div class="lp-how-grid">
          <div
            v-for="step in howItWorks"
            :key="step.step"
            class="lp-how-card"
          >
            <div class="lp-how-step">{{ step.step }}</div>
            <div class="lp-how-icon" :style="{ background: step.iconBg, color: step.iconColor }">
              <AppIcon :name="step.icon" :size="24" />
            </div>
            <h3 class="lp-how-title">{{ step.title }}</h3>
            <p class="lp-how-desc">{{ step.desc }}</p>
          </div>
        </div>
      </div>

      <!-- Shop by Category -->
      <div class="lp-section-inline">
        <div class="between" style="margin-bottom:18px">
          <h3 style="font-size:20px;font-weight:800;margin:0">Shop by Category</h3>
          <a
            class="link"
            style="cursor:pointer"
            @click="isAuthenticated ? router.push('/buyer/categories') : goAuth('/login')"
          >View all →</a>
        </div>
        <div class="grid lp-cat-grid" style="margin-bottom:var(--gap)">
          <button
            v-for="c in categories.slice(0, 8)"
            :key="c.name"
            class="cat-card"
            style="border:none;padding:0;text-align:left;width:100%"
            @click="isAuthenticated ? router.push('/buyer/categories') : goAuth('/login')"
          >
            <div
              class="img ph-stripe"
              style="height:130px;display:grid;place-items:center"
              :style="{ background: `linear-gradient(145deg, ${TINTS[c.tint]?.[0] ?? '#f1f5f9'} 0%, ${TINTS[c.tint]?.[0] ?? '#e2e8f0'}cc 100%)` }"
            >
              <AppTile :icon="c.icon" :tint="c.tint" :size="52" :radius="16" />
            </div>
            <div class="meta">
              <div class="n">{{ c.name }}</div>
              <div class="c">{{ c.items.toLocaleString() }} items</div>
            </div>
          </button>
        </div>
      </div>

      <!-- Featured Stores -->
      <div class="lp-section-inline">
        <div class="between" style="margin-bottom:18px">
          <h3 style="font-size:20px;font-weight:800;margin:0">Featured Stores</h3>
          <a class="link" style="cursor:pointer" @click="isAuthenticated ? router.push('/buyer/stores') : goAuth('/login')">View all →</a>
        </div>
        <div class="lp-stores-row">
          <button
            v-for="s in stores"
            :key="s.name"
            class="store-chip"
            style="border:none;background:none"
            @click="isAuthenticated ? router.push('/buyer/stores') : goAuth('/login')"
          >
            <div class="circ" :style="{ background: TINTS[s.tint][0], color: TINTS[s.tint][1] }">
              {{ s.name.split(' ').map((w: string) => w[0]).slice(0, 2).join('') }}
            </div>
            <div class="sn">{{ s.name }}</div>
            <div class="sr">
              <AppIcon name="star" :size="12" style="color:#F59E0B;fill:#F59E0B" />
              {{ s.rating }}
            </div>
          </button>
        </div>
      </div>

      <!-- Flash Deals / Search Results -->
      <div class="lp-section-inline">
        <div class="between" style="margin-bottom:18px">
          <div class="center gap12">
            <h3 style="font-size:20px;font-weight:800;margin:0">
              {{ searchMode ? `Results for "${searchQ}"` : 'Flash Deals' }}
            </h3>
            <span v-if="!searchMode" class="lp-flash-badge">
              <span class="lp-flash-dot" />
              Ends in 2h 14m
            </span>
            <span v-if="searching" class="lp-flash-badge" style="background:#eff6ff;color:#1d4ed8">
              Searching…
            </span>
          </div>
          <a v-if="!searchMode" class="link" style="cursor:pointer" @click="isAuthenticated ? router.push('/buyer/home') : goAuth('/login')">See all deals →</a>
        </div>
        <div v-if="products.length === 0 && !searching" style="text-align:center;padding:48px;color:var(--muted)">
          No products found for "{{ searchQ }}"
        </div>
        <div class="grid lp-prod-grid" style="margin-bottom:var(--gap)">
          <div
            v-for="p in (searchMode ? products : products.slice(0, 4))"
            :key="p.id"
            class="mp-card"
            @click="addToGuestCart(p)"
          >
            <div
              class="img ph-stripe"
              style="height:162px;display:grid;place-items:center;position:relative"
              :style="{ background: `linear-gradient(145deg, ${TINTS[p.tint]?.[0] ?? '#f1f5f9'} 0%, ${TINTS[p.tint]?.[0] ?? '#e2e8f0'}bb 100%)` }"
            >
              <span v-if="p.off" class="off-badge">-{{ p.off }}%</span>
              <button class="heart icon-btn" style="width:32px;height:32px;border-radius:8px" @click.stop="goAuth('/login')" aria-label="Wishlist">
                <AppIcon name="heart" :size="15" />
              </button>
              <AppTile :icon="p.icon" :tint="p.tint" :size="58" :radius="18" />
            </div>
            <div class="pb">
              <div class="st">{{ p.store }}</div>
              <div class="nm">{{ p.name }}</div>
              <div class="rt">
                <AppIcon name="star" :size="12" style="color:#F59E0B;fill:#F59E0B" />
                {{ p.rating }} · {{ p.sold }} sold
              </div>
              <div class="price-row">
                <span class="price-now">GH₵ {{ p.price }}</span>
                <span v-if="p.was" class="price-was">GH₵ {{ p.was }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Trending Now -->
      <template v-if="!searchMode">
        <div class="lp-section-inline">
          <div class="between" style="margin-bottom:18px">
            <h3 style="font-size:20px;font-weight:800;margin:0">Trending Now</h3>
            <a class="link" style="cursor:pointer" @click="isAuthenticated ? router.push('/buyer/home') : goAuth('/login')">View all →</a>
          </div>
          <div class="grid lp-prod-grid" style="margin-bottom:var(--gap)">
            <div
              v-for="p in products.slice(4)"
              :key="p.id"
              class="mp-card"
              @click="addToGuestCart(p)"
            >
              <div
                class="img ph-stripe"
                style="height:162px;display:grid;place-items:center;position:relative"
                :style="{ background: `linear-gradient(145deg, ${TINTS[p.tint]?.[0] ?? '#f1f5f9'} 0%, ${TINTS[p.tint]?.[0] ?? '#e2e8f0'}bb 100%)` }"
              >
                <span v-if="p.off" class="off-badge">-{{ p.off }}%</span>
                <AppTile :icon="p.icon" :tint="p.tint" :size="58" :radius="18" />
              </div>
              <div class="pb">
                <div class="st">{{ p.store }}</div>
                <div class="nm">{{ p.name }}</div>
                <div class="rt">
                  <AppIcon name="star" :size="12" style="color:#F59E0B;fill:#F59E0B" />
                  {{ p.rating }} · {{ p.sold }} sold
                </div>
                <div class="price-row">
                  <span class="price-now">GH₵ {{ p.price }}</span>
                  <span v-if="p.was" class="price-was">GH₵ {{ p.was }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- ═══ ROLE CTA SECTION ═══ -->
      <div class="lp-roles-section">
        <div class="lp-section-head" style="margin-bottom:36px">
          <div class="lp-section-label">Join KINTA</div>
          <h2 class="lp-section-title" style="color:#fff">One platform, three ways to earn</h2>
          <p class="lp-section-sub" style="color:rgba(255,255,255,.65)">Whether you sell, shop, or deliver — KINTA powers your income</p>
        </div>
        <div class="lp-roles-grid">
          <div
            v-for="r in roleCards"
            :key="r.role"
            class="lp-role-card"
            :style="{ background: r.bg }"
          >
            <div class="lp-role-icon">
              <AppIcon :name="r.icon" :size="22" />
            </div>
            <div class="lp-role-title">{{ r.title }}</div>
            <div class="lp-role-subtitle">{{ r.subtitle }}</div>
            <p class="lp-role-desc">{{ r.desc }}</p>
            <ul class="lp-role-features">
              <li v-for="f in r.features" :key="f">
                <AppIcon name="check" :size="13" :style="{ color: r.accentColor }" />
                {{ f }}
              </li>
            </ul>
            <button
              class="lp-role-cta"
              :style="{ color: r.accentColor, borderColor: `${r.accentColor}40` }"
              @click="getStarted(r.role)"
            >
              {{ r.cta }} →
            </button>
          </div>
        </div>
      </div>

      <!-- Guest sign-up banner -->
      <div v-if="!isAuthenticated" class="lp-guest-banner">
        <div>
          <h3 style="margin:0 0 6px;font-size:19px;font-weight:800;color:#fff">
            Get the full KINTA experience
          </h3>
          <p style="margin:0;color:rgba(255,255,255,.8);font-size:14px">
            Track orders, save wishlists, pay securely with escrow, and more.
          </p>
        </div>
        <div class="center gap12">
          <button
            class="btn"
            style="background:#fff;color:var(--green);font-weight:700;padding:12px 22px"
            @click="goAuth('/signup')"
          >
            Create free account
          </button>
          <button
            class="btn"
            style="background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25);padding:12px 22px"
            @click="goAuth('/login')"
          >
            Sign in
          </button>
        </div>
      </div>
    </main>

    <!-- ═══ FOOTER ═══ -->
    <footer class="lp-footer">
      <div class="lp-footer-inner">
        <div class="lp-footer-brand">
          <KintaLogo :size="30" variant="white" />
          <p class="lp-footer-tagline">Africa's all-in-one commerce platform. Trade, pay, and deliver with confidence.</p>
          <div class="lp-footer-socials">
            <a class="lp-social-btn" href="#" aria-label="Twitter/X">
              <AppIcon name="send" :size="15" />
            </a>
            <a class="lp-social-btn" href="#" aria-label="Instagram">
              <AppIcon name="sparkles" :size="15" />
            </a>
            <a class="lp-social-btn" href="#" aria-label="LinkedIn">
              <AppIcon name="external" :size="15" />
            </a>
          </div>
        </div>

        <div class="lp-footer-links">
          <div class="lp-footer-col">
            <div class="lp-footer-col-title">Platform</div>
            <a class="lp-footer-link" @click="goAuth('/login')">Marketplace</a>
            <a class="lp-footer-link" @click="getStarted('seller')">Seller Hub</a>
            <a class="lp-footer-link" @click="getStarted('rider')">Logistics</a>
            <a class="lp-footer-link" @click="goAuth('/login')">KINTA Pay</a>
            <a class="lp-footer-link" @click="goAuth('/login')">Escrow</a>
          </div>
          <div class="lp-footer-col">
            <div class="lp-footer-col-title">Sellers</div>
            <a class="lp-footer-link" @click="getStarted('seller')">Open a store</a>
            <a class="lp-footer-link" @click="goAuth('/login')">Pricing plans</a>
            <a class="lp-footer-link" @click="goAuth('/login')">WhatsApp store</a>
            <a class="lp-footer-link" @click="goAuth('/login')">AI tools</a>
            <a class="lp-footer-link" @click="goAuth('/login')">Analytics</a>
          </div>
          <div class="lp-footer-col">
            <div class="lp-footer-col-title">Support</div>
            <a class="lp-footer-link" href="#">Help Center</a>
            <a class="lp-footer-link" href="#">Contact us</a>
            <a class="lp-footer-link" href="#">Report an issue</a>
            <a class="lp-footer-link" href="#">System status</a>
          </div>
          <div class="lp-footer-col">
            <div class="lp-footer-col-title">Legal</div>
            <RouterLink class="lp-footer-link" to="/terms">Terms of Service</RouterLink>
            <RouterLink class="lp-footer-link" to="/privacy">Privacy Policy</RouterLink>
            <a class="lp-footer-link" href="#">Cookie Policy</a>
            <a class="lp-footer-link" href="#">Compliance</a>
          </div>
        </div>
      </div>

      <div class="lp-footer-bottom">
        <span>© 2025 KINTA Commerce OS. Built for Africa. 🌍</span>
        <div class="center gap16">
          <span class="lp-footer-flag">🇬🇭 Ghana</span>
          <span class="lp-footer-flag">🇳🇬 Nigeria</span>
          <span class="lp-footer-flag">🇰🇪 Kenya</span>
          <span class="lp-footer-flag">🇿🇦 South Africa</span>
        </div>
      </div>
    </footer>

  </div>
</template>

<style scoped>
/* ── Root ─────────────────────────────────────────────────────────── */
.lp-root { min-height: 100vh; background: var(--bg); display: flex; flex-direction: column; }

/* ── Navbar ───────────────────────────────────────────────────────── */
.lp-nav {
  position: sticky; top: 0; z-index: 100;
  background: rgba(255,255,255,.96); backdrop-filter: blur(16px) saturate(180%);
  border-bottom: 1px solid var(--border); height: 64px;
}
.lp-nav-inner {
  max-width: 1400px; margin: 0 auto; padding: 0 24px;
  height: 100%; display: flex; align-items: center; gap: 12px;
}
.lp-logo {
  display: flex; align-items: center; gap: 8px; text-decoration: none;
  flex: 0 0 auto; white-space: nowrap;
}
.lp-loc {
  display: flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 600;
  color: var(--ink-2); border: none; background: none; cursor: pointer; white-space: nowrap;
  padding: 6px 10px; border-radius: var(--r-sm); flex: 0 0 auto;
  transition: background var(--t-fast);
}
.lp-loc:hover { background: var(--surface-2); }
.lp-search {
  flex: 1; display: flex; align-items: center; gap: 10px;
  background: var(--surface-2); border: 1.5px solid var(--border);
  border-radius: 12px; padding: 0 14px; height: 42px; min-width: 0;
  transition: border-color var(--t-fast), box-shadow var(--t-fast);
}
.lp-search:focus-within { border-color: var(--accent); background: var(--surface); box-shadow: var(--shadow-focus); }
.lp-search input { flex: 1; border: none; background: none; outline: none; font-size: 14px; color: var(--ink); font-family: inherit; }
.lp-search input::placeholder { color: var(--muted-2); }
.lp-search-clear { border: none; background: none; cursor: pointer; color: var(--muted); padding: 4px; display: grid; place-items: center; border-radius: 6px; }
.lp-search-clear:hover { color: var(--ink); }
.lp-search-send {
  display: grid; place-items: center; border: none; cursor: pointer;
  background: var(--accent); color: #fff; border-radius: 8px;
  width: 28px; height: 28px; flex: 0 0 28px;
  transition: background var(--t-fast), opacity var(--t-fast);
}
.lp-search-send:hover { background: var(--green-700); }
.lp-search-send:disabled { opacity: .6; cursor: default; }
.lp-spin {
  width: 13px; height: 13px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,.35);
  border-top-color: #fff;
  animation: spin .6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.lp-nav-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.lp-cart-btn { position: relative; }
.lp-cart-badge {
  position: absolute; top: -6px; right: -6px; min-width: 17px; height: 17px;
  border-radius: 9px; background: var(--accent); color: #fff; font-size: 10px;
  font-weight: 700; display: grid; place-items: center; padding: 0 3px;
  border: 2px solid var(--surface);
}
.lp-profile-btn {
  display: flex; align-items: center; gap: 9px;
  border: 1.5px solid var(--border); background: var(--surface);
  border-radius: 12px; padding: 6px 12px; cursor: pointer; transition: var(--t-fast);
}
.lp-profile-btn:hover { border-color: var(--accent); background: var(--green-50); }
.lp-av { width: 30px; height: 30px; border-radius: 50%; flex: 0 0 30px; }
.lp-profile-name { font-weight: 700; font-size: 13px; color: var(--ink); line-height: 1.2; }
.lp-profile-role { font-size: 11px; color: var(--accent); font-weight: 600; }

/* ── Cart dropdown ────────────────────────────────────────────────── */
.lp-cart-drop {
  position: fixed; top: 68px; right: 20px; z-index: 200;
  width: 340px; background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--r-lg); box-shadow: var(--shadow-xl); padding: 18px;
  animation: fadeUp .18s ease;
}
.lp-cart-empty { text-align: center; padding: 24px; color: var(--muted); display: flex; flex-direction: column; align-items: center; gap: 8px; }
.lp-cart-empty p { font-size: 13.5px; margin: 0; }
.lp-cart-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--border-3); }
.lp-cart-item:last-child { border-bottom: none; }

/* ── Hero ─────────────────────────────────────────────────────────── */
.lp-hero {
  position: relative; overflow: hidden; min-height: 580px;
  background: linear-gradient(140deg, #071c0e 0%, #0a3d1a 25%, #0f5c2d 55%, #16A34A 85%, #22c55e 100%);
  display: flex; align-items: center;
}
.lp-hero-bg { position: absolute; inset: 0; pointer-events: none; }
.lp-orb {
  position: absolute; border-radius: 50%;
  background: radial-gradient(circle, rgba(34,197,94,.22), transparent 70%);
}
.lp-orb-1 { width: 600px; height: 600px; top: -200px; right: -100px; }
.lp-orb-2 { width: 400px; height: 400px; bottom: -150px; left: -80px; background: radial-gradient(circle, rgba(255,255,255,.06), transparent 70%); }
.lp-orb-3 { width: 300px; height: 300px; top: 50%; right: 280px; transform: translateY(-50%); background: radial-gradient(circle, rgba(34,197,94,.12), transparent 70%); }

.lp-hero-inner {
  max-width: 1400px; margin: 0 auto; padding: 80px 40px;
  display: flex; align-items: center; gap: 60px; width: 100%; position: relative; z-index: 1;
}
.lp-hero-copy { flex: 1; max-width: 560px; }

.lp-hero-pill {
  display: inline-flex; align-items: center; gap: 8px;
  background: rgba(255,255,255,.12); backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,.2);
  color: rgba(255,255,255,.9); font-size: 13px; font-weight: 600;
  padding: 7px 14px; border-radius: 30px; margin-bottom: 24px;
  letter-spacing: .01em;
}
.lp-pill-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; flex: 0 0 7px; animation: pulse 2s infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .4; } }

.lp-hero-h1 {
  font-family: var(--font-head); font-size: 52px; font-weight: 900;
  color: #fff; line-height: 1.1; letter-spacing: -.03em; margin: 0 0 20px;
}
.lp-hero-h1-accent {
  background: linear-gradient(135deg, #86efac, #4ade80);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.lp-hero-sub {
  color: rgba(255,255,255,.8); font-size: 16.5px; line-height: 1.65;
  margin: 0 0 32px; max-width: 480px;
}
.lp-hero-ctas { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 28px; }
.lp-cta-primary {
  display: inline-flex; align-items: center; gap: 8px;
  background: #fff; color: var(--green-700); font-weight: 700; font-size: 15px;
  padding: 14px 26px; border-radius: 12px; border: none; cursor: pointer;
  box-shadow: 0 8px 24px rgba(0,0,0,.2); transition: all var(--t-fast);
}
.lp-cta-primary:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(0,0,0,.25); }
.lp-cta-ghost {
  display: inline-flex; align-items: center; gap: 8px;
  background: rgba(255,255,255,.12); color: rgba(255,255,255,.9); font-weight: 600; font-size: 15px;
  padding: 14px 26px; border-radius: 12px; border: 1.5px solid rgba(255,255,255,.25); cursor: pointer;
  backdrop-filter: blur(8px); transition: all var(--t-fast);
}
.lp-cta-ghost:hover { background: rgba(255,255,255,.2); border-color: rgba(255,255,255,.4); }
.lp-hero-trust { display: flex; gap: 12px; flex-wrap: wrap; }
.lp-trust-pill {
  display: inline-flex; align-items: center; gap: 6px;
  color: rgba(255,255,255,.75); font-size: 13px; font-weight: 500;
}
.lp-trust-pill svg { color: #4ade80; }

/* Hero floating cards */
.lp-hero-visual { flex: 0 0 auto; display: flex; flex-direction: column; gap: 14px; }
.lp-float-card {
  background: rgba(255,255,255,.96); backdrop-filter: blur(16px);
  border-radius: 16px; padding: 16px 20px;
  box-shadow: 0 20px 40px rgba(0,0,0,.18), 0 4px 8px rgba(0,0,0,.1);
  min-width: 240px; max-width: 280px;
}
.lp-float-1 { animation: floatY 4s ease-in-out infinite; }
.lp-float-2 { animation: floatY 4s ease-in-out infinite .8s; }
.lp-float-3 { animation: floatY 4s ease-in-out infinite 1.6s; }
@keyframes floatY { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

.lp-fc-label { font-size: 12px; color: var(--muted); font-weight: 600; margin-bottom: 4px; text-transform: uppercase; letter-spacing: .05em; }
.lp-fc-value { font-family: var(--font-head); font-size: 24px; font-weight: 800; color: var(--ink); letter-spacing: -.02em; }
.lp-fc-delta { display: flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 600; color: var(--muted); margin-top: 4px; }
.lp-fc-notif-ico { width: 28px; height: 28px; border-radius: 8px; background: var(--green-soft); color: var(--accent); display: grid; place-items: center; flex: 0 0 28px; }
.lp-fc-shield { width: 28px; height: 28px; border-radius: 8px; background: #eff6ff; color: #1d4ed8; display: grid; place-items: center; flex: 0 0 28px; }
.lp-fc-notif-t1 { font-weight: 700; font-size: 13px; color: var(--ink); }
.lp-fc-notif-t2 { font-size: 12px; color: var(--muted); margin-top: 2px; }

/* ── Stats Bar ────────────────────────────────────────────────────── */
.lp-stats-bar {
  background: var(--surface); border-bottom: 1px solid var(--border);
  box-shadow: 0 2px 8px rgba(15,23,42,.04);
}
.lp-stats-inner {
  max-width: 1400px; margin: 0 auto; padding: 0 40px;
  display: flex; align-items: stretch;
}
.lp-stat-item { display: flex; align-items: center; flex: 1; position: relative; }
.lp-stat-sep {
  position: absolute; left: 0; top: 24px; bottom: 24px;
  width: 1px; background: var(--border);
}
.lp-stat-content { padding: 24px 32px; flex: 1; text-align: center; }
.lp-stat-num { font-family: var(--font-head); font-size: 26px; font-weight: 900; color: var(--ink); letter-spacing: -.02em; }
.lp-stat-label { font-size: 13px; color: var(--muted); font-weight: 500; margin-top: 3px; }

/* ── Main ─────────────────────────────────────────────────────────── */
.lp-main { max-width: 1400px; margin: 0 auto; padding: 32px 24px 0; width: 100%; }

/* Section helpers */
.lp-section { margin-bottom: 56px; }
.lp-section-inline { margin-bottom: var(--gap); }
.lp-section-head { text-align: center; margin-bottom: 40px; }
.lp-section-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: var(--accent); margin-bottom: 10px; }
.lp-section-title { font-size: 34px; font-weight: 900; color: var(--ink); letter-spacing: -.025em; margin: 0 0 12px; }
.lp-section-sub { font-size: 16px; color: var(--muted); max-width: 480px; margin: 0 auto; line-height: 1.6; }

/* How it works */
.lp-how-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 24px; }
.lp-how-card {
  background: var(--surface); border: 1px solid var(--border-3); border-radius: var(--r-xl);
  padding: 32px 28px; position: relative; transition: all var(--t-base);
  box-shadow: var(--shadow-sm);
}
.lp-how-card:hover { box-shadow: var(--shadow-lg); transform: translateY(-4px); border-color: var(--border); }
.lp-how-step {
  font-size: 11px; font-weight: 800; letter-spacing: .1em; color: var(--muted-2);
  text-transform: uppercase; margin-bottom: 18px;
}
.lp-how-icon {
  width: 56px; height: 56px; border-radius: 18px; display: grid; place-items: center;
  margin-bottom: 20px; transition: transform var(--t-spring);
}
.lp-how-card:hover .lp-how-icon { transform: scale(1.1) rotate(-4deg); }
.lp-how-title { font-size: 18px; font-weight: 800; color: var(--ink); margin: 0 0 10px; }
.lp-how-desc { font-size: 14.5px; color: var(--muted); line-height: 1.65; margin: 0; }

/* Category & product grids */
.lp-cat-grid  { grid-template-columns: repeat(4,1fr); }
.lp-prod-grid { grid-template-columns: repeat(4,1fr); }

/* Stores */
.lp-stores-row {
  display: flex; gap: 28px; overflow-x: auto; padding-bottom: 12px;
  margin-bottom: var(--gap); scrollbar-width: none;
}
.lp-stores-row::-webkit-scrollbar { display: none; }

/* Flash badge */
.lp-flash-badge {
  display: inline-flex; align-items: center; gap: 6px;
  background: #fde8e8; color: #b91c1c; font-size: 12px; font-weight: 700;
  padding: 4px 11px; border-radius: 30px;
}
.lp-flash-dot {
  width: 6px; height: 6px; border-radius: 50%; background: #ef4444;
  flex: 0 0 6px; animation: pulse 1.5s infinite;
}

/* Role cards */
.lp-roles-section {
  border-radius: var(--r-xl); padding: 56px 48px;
  background: linear-gradient(140deg, #0a1628 0%, #0f2240 50%, #0a3820 100%);
  margin-bottom: var(--gap);
}
.lp-roles-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 20px; }
.lp-role-card {
  border-radius: var(--r-lg); padding: 32px 28px; position: relative; overflow: hidden;
  transition: transform var(--t-base), box-shadow var(--t-base);
  border: 1px solid rgba(255,255,255,.08);
}
.lp-role-card:hover { transform: translateY(-6px); box-shadow: 0 24px 48px rgba(0,0,0,.3); }
.lp-role-card::before {
  content: ''; position: absolute; top: -40px; right: -40px; width: 160px; height: 160px;
  border-radius: 50%; background: rgba(255,255,255,.04); pointer-events: none;
}
.lp-role-icon {
  width: 48px; height: 48px; border-radius: 14px;
  background: rgba(255,255,255,.12); color: #fff;
  display: grid; place-items: center; margin-bottom: 20px;
}
.lp-role-title { font-size: 22px; font-weight: 800; color: #fff; margin-bottom: 4px; letter-spacing: -.02em; }
.lp-role-subtitle { font-size: 13px; color: rgba(255,255,255,.55); font-weight: 500; margin-bottom: 16px; }
.lp-role-desc { font-size: 14px; color: rgba(255,255,255,.7); line-height: 1.65; margin: 0 0 20px; }
.lp-role-features { list-style: none; margin: 0 0 24px; padding: 0; display: flex; flex-direction: column; gap: 9px; }
.lp-role-features li { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: rgba(255,255,255,.75); font-weight: 500; }
.lp-role-cta {
  display: inline-flex; align-items: center; gap: 6px;
  background: rgba(255,255,255,.08); border: 1.5px solid; border-radius: var(--r-sm);
  font-size: 14px; font-weight: 700; padding: 11px 20px; cursor: pointer;
  transition: background var(--t-fast); backdrop-filter: blur(4px);
}
.lp-role-cta:hover { background: rgba(255,255,255,.14); }

/* Guest banner */
.lp-guest-banner {
  background: linear-gradient(120deg, #0c5c33, #16A34A);
  border-radius: var(--r-xl); padding: 32px 40px;
  display: flex; align-items: center; justify-content: space-between;
  gap: 24px; flex-wrap: wrap; margin-bottom: var(--gap);
}

/* ── Footer ───────────────────────────────────────────────────────── */
.lp-footer {
  background: var(--navy); margin-top: 24px;
}
.lp-footer-inner {
  max-width: 1400px; margin: 0 auto; padding: 56px 40px 40px;
  display: grid; grid-template-columns: 280px 1fr; gap: 60px;
}
.lp-footer-tagline { color: rgba(255,255,255,.45); font-size: 13.5px; line-height: 1.6; margin-top: 14px; max-width: 240px; }
.lp-footer-socials { display: flex; gap: 8px; margin-top: 20px; }
.lp-social-btn {
  width: 36px; height: 36px; border-radius: 10px;
  background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.1);
  display: grid; place-items: center; color: rgba(255,255,255,.55);
  transition: var(--t-fast); cursor: pointer;
}
.lp-social-btn:hover { background: rgba(255,255,255,.13); color: rgba(255,255,255,.9); }
.lp-footer-links { display: grid; grid-template-columns: repeat(4,1fr); gap: 32px; }
.lp-footer-col { display: flex; flex-direction: column; gap: 10px; }
.lp-footer-col-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: rgba(255,255,255,.35); margin-bottom: 4px; }
.lp-footer-link { color: rgba(255,255,255,.55); font-size: 13.5px; cursor: pointer; transition: color var(--t-fast); }
.lp-footer-link:hover { color: rgba(255,255,255,.9); }
.lp-footer-bottom {
  max-width: 1400px; margin: 0 auto; padding: 20px 40px;
  border-top: 1px solid rgba(255,255,255,.06);
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
  color: rgba(255,255,255,.3); font-size: 13px;
}
.lp-footer-flag { font-size: 12.5px; color: rgba(255,255,255,.4); }

/* ── Responsive ───────────────────────────────────────────────────── */
@media (max-width: 1100px) {
  .lp-hero-visual { display: none; }
  .lp-hero-h1 { font-size: 42px; }
  .lp-hero-inner { padding: 60px 32px; }
  .lp-footer-inner { grid-template-columns: 1fr; gap: 40px; }
  .lp-footer-links { grid-template-columns: repeat(2,1fr); }
  .lp-stats-inner { padding: 0 24px; }
  .lp-roles-section { padding: 40px 28px; }
}
@media (max-width: 900px) {
  .lp-loc { display: none; }
  .lp-nav-inner { gap: 10px; }
  .lp-how-grid { grid-template-columns: 1fr; gap: 16px; }
  .lp-roles-grid { grid-template-columns: 1fr; gap: 16px; }
  .lp-cat-grid { grid-template-columns: repeat(2,1fr); }
  .lp-prod-grid { grid-template-columns: repeat(2,1fr); }
  .lp-section-title { font-size: 26px; }
  .lp-stats-inner { flex-wrap: wrap; }
  .lp-stat-item { flex: 0 0 50%; }
  .lp-stat-sep { display: none; }
}
@media (max-width: 600px) {
  .lp-hero-h1 { font-size: 32px; }
  .lp-hero-inner { padding: 48px 20px; }
  .lp-cta-primary, .lp-cta-ghost { padding: 12px 20px; font-size: 14px; }
  .lp-hero-ctas { flex-direction: column; align-items: flex-start; }
  .lp-main { padding: 24px 16px 0; }
  .lp-footer-inner { padding: 40px 20px 32px; }
  .lp-footer-links { grid-template-columns: 1fr 1fr; }
  .lp-footer-bottom { padding: 16px 20px; flex-direction: column; align-items: flex-start; }
  .lp-roles-section { padding: 32px 20px; }
  .lp-guest-banner { padding: 24px 20px; }
  .lp-role-card { padding: 24px 20px; }
}
</style>
