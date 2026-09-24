<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { quickTiles } from '@/data/buyer'
import { TINTS } from '@/data'
import { publicService, type MappedProduct, type MappedCategory, type MappedStore } from '@/services/public'
import ProductCard from '@/components/buyer/ProductCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const router = useRouter()

const products   = ref<MappedProduct[]>([])
const categories = ref<MappedCategory[]>([])
const stores     = ref<MappedStore[]>([])
const loading    = ref(true)

onMounted(async () => {
  const [p, c, s] = await Promise.allSettled([
    publicService.getProducts({ limit: 12 }),
    publicService.getCategories(),
    publicService.getStores(8),
  ])
  if (p.status === 'fulfilled' && p.value.length) products.value   = p.value
  if (c.status === 'fulfilled' && c.value.length) categories.value = c.value
  if (s.status === 'fulfilled' && s.value.length) stores.value     = s.value
  loading.value = false
})

const flashDeals  = computed(() => products.value.slice(0, 4))
const trendingNow = computed(() => products.value.slice(4))

function visitStore(s: MappedStore) {
  const id = s.id ?? s.name.toLowerCase().replace(/\s+/g, '-')
  router.push(`/buyer/store/${id}`)
}
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="empty" style="padding:80px 0">
      <div class="empty-icon"><AppIcon name="sparkles" :size="28" /></div>
      <p>Loading marketplace...</p>
    </div>

    <template v-else>
      <!-- Hero Banner -->
      <div class="hero" style="margin-bottom:var(--gap)">
        <div style="position:relative;z-index:1;max-width:540px">
          <div style="display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.25);padding:5px 13px;border-radius:30px;margin-bottom:16px;font-size:12.5px;font-weight:600;color:rgba(255,255,255,.9)">
            <span style="width:6px;height:6px;border-radius:50%;background:#4ade80;display:inline-block" />
            {{ stores.length ? stores.length + ' stores on KINTA' : 'Verified sellers live now' }}
          </div>
          <h1 style="color:#fff;font-size:34px;line-height:1.15;font-weight:900;letter-spacing:-.025em;margin:0 0 14px">
            Everything you need,<br />from local to global.
          </h1>
          <p style="color:rgba(255,255,255,.82);font-size:15px;margin:0 0 26px;font-weight:500;line-height:1.55">
            Shop from thousands of verified sellers. Escrow protection on every order.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button
              class="btn"
              style="background:#fff;color:var(--green-700);font-weight:700;padding:12px 22px;font-size:14.5px;box-shadow:0 8px 24px rgba(0,0,0,.18)"
              @click="router.push('/buyer/categories')"
            >
              Shop now →
            </button>
            <button
              class="btn"
              style="background:rgba(255,255,255,.12);color:#fff;border:1.5px solid rgba(255,255,255,.3);padding:12px 22px;font-size:14.5px;backdrop-filter:blur(8px)"
              @click="router.push('/buyer/stores')"
            >
              Browse stores
            </button>
          </div>
        </div>
        <!-- Trust bubbles -->
        <div style="position:absolute;right:56px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:12px">
          <div
            v-for="(item, i) in [{ icon:'shield', label:'Escrow safe' }, { icon:'check', label:'Verified sellers' }, { icon:'truck', label:'Fast delivery' }]"
            :key="i"
            style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.95);padding:10px 16px;border-radius:12px;box-shadow:0 12px 28px rgba(0,0,0,.18);min-width:160px"
          >
            <div style="width:32px;height:32px;border-radius:9px;background:var(--green-soft);display:grid;place-items:center;color:var(--green-700);flex:0 0 32px">
              <AppIcon :name="item.icon" :size="17" />
            </div>
            <span style="font-size:13px;font-weight:700;color:var(--ink)">{{ item.label }}</span>
          </div>
        </div>
      </div>

      <!-- Quick tiles -->
      <div class="qtiles" style="margin-bottom:var(--gap)">
        <button
          v-for="t in quickTiles"
          :key="t.name"
          class="qtile"
          @click="router.push(t.route)"
        >
          <div class="qi" :style="{ background: TINTS[t.tint][0], color: TINTS[t.tint][1] }">
            <AppIcon :name="t.icon" :size="22" />
          </div>
          <div class="qn">{{ t.name }}</div>
          <div class="qs">{{ t.sub }}</div>
        </button>
      </div>

      <!-- Categories -->
      <div v-if="categories.length > 0">
        <div class="between" style="margin-bottom:18px">
          <h3 style="font-size:20px;font-weight:800;margin:0">Shop by Category</h3>
          <RouterLink to="/buyer/categories" class="link">View all →</RouterLink>
        </div>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
          <button
            v-for="c in categories.slice(0,8)"
            :key="c.name"
            class="cat-card"
            style="border:none;padding:0;text-align:left;cursor:pointer;width:100%"
            @click="router.push('/buyer/categories')"
          >
            <div
              class="img"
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
      <div v-if="stores.length > 0">
        <div class="between" style="margin-bottom:18px">
          <h3 style="font-size:20px;font-weight:800;margin:0">Featured Stores</h3>
          <RouterLink to="/buyer/stores" class="link">View all →</RouterLink>
        </div>
        <div style="display:flex;gap:24px;overflow-x:auto;padding-bottom:10px;margin-bottom:var(--gap);scrollbar-width:none">
          <button
            v-for="s in stores"
            :key="s.name"
            class="store-chip"
            style="border:none;background:none;min-width:88px"
            @click="visitStore(s)"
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

      <!-- Flash Deals -->
      <div v-if="flashDeals.length > 0">
        <div class="between" style="margin-bottom:18px">
          <div class="center gap12">
            <h3 style="font-size:20px;font-weight:800;margin:0">Flash Deals</h3>
            <span style="display:inline-flex;align-items:center;gap:6px;background:#fde8e8;color:#b91c1c;font-size:12px;font-weight:700;padding:4px 11px;border-radius:30px">
              <span style="width:6px;height:6px;border-radius:50%;background:#ef4444;display:inline-block;animation:pulse 1.5s infinite" />
              Ends in 2h 14m
            </span>
          </div>
          <RouterLink to="/buyer/categories" class="link">See all deals →</RouterLink>
        </div>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
          <ProductCard v-for="p in flashDeals" :key="p.id" :product="p as any" />
        </div>
      </div>

      <!-- Trending Products -->
      <div v-if="trendingNow.length > 0">
        <div class="between" style="margin-bottom:18px">
          <h3 style="font-size:20px;font-weight:800;margin:0">Trending Now</h3>
          <RouterLink to="/buyer/categories" class="link">View all →</RouterLink>
        </div>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);padding-bottom:8px">
          <ProductCard v-for="p in trendingNow" :key="p.id" :product="p as any" />
        </div>
      </div>

      <!-- Full empty state -->
      <div v-if="products.length === 0 && !loading" class="empty" style="padding:60px 0">
        <div class="empty-icon"><AppIcon name="layers" :size="32" /></div>
        <h4>No products available yet</h4>
        <p>Check back soon for new listings.</p>
      </div>
    </template>
  </div>
</template>