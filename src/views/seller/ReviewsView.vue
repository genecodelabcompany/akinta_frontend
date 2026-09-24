<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { reviewsService, type ApiReview, type StoreReviewSummary } from '@/services/reviews'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

/**
 * Seller: reviews across the store's products.
 *
 * Backed by `GET /reviews/store/me`, which returns the visible reviews plus an
 * aggregate summary (average, total, verified, per-star distribution).
 */

const loading = ref(true)
const error = ref('')

const reviews = ref<ApiReview[]>([])
const summary = ref<StoreReviewSummary>({ total: 0, average: 0, verified: 0, distribution: [0, 0, 0, 0, 0] })
const total = ref(0)
const page = ref(1)
const limit = ref(10)
const ratingFilter = ref(0)

const maxCount = computed(() => Math.max(1, ...summary.value.distribution))
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit.value)))
const productCount = computed(() => new Set(reviews.value.map(r => r.productId)).size)

function stars(n: number) {
  return Array.from({ length: 5 }, (_, i) => i + 1 <= Math.round(n))
}
function distributionPercent(count: number) {
  return Math.round((count / maxCount.value) * 100)
}
function authorOf(r: ApiReview) {
  return `${r.user?.firstName ?? ''} ${r.user?.lastName ?? ''}`.trim() || 'Buyer'
}
function initialsOf(r: ApiReview) {
  return `${r.user?.firstName?.[0] ?? ''}${r.user?.lastName?.[0] ?? ''}`.toUpperCase() || 'B'
}
function dateLabel(iso: string) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function starFilter(v: number) {
  ratingFilter.value = ratingFilter.value === v ? 0 : v
  page.value = 1
  load()
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await reviewsService.getStoreReviews({
      page: page.value,
      limit: limit.value,
      ...(ratingFilter.value ? { rating: ratingFilter.value } : {}),
    })
    reviews.value = Array.isArray(res.items) ? res.items : []
    summary.value = res.summary
    total.value = res.total
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message || e?.message || 'Failed to load reviews'
  } finally {
    loading.value = false
  }
}

function nextPage() {
  if (page.value >= totalPages.value) return
  page.value += 1
  load()
}
function prevPage() {
  if (page.value <= 1) return
  page.value -= 1
  load()
}

onMounted(load)
</script>

<template>
  <div class="view-anim">
    <PageHead title="Reviews" sub="What customers say about your products">
      <button class="btn btn-ghost" @click="load">
        <AppIcon name="refresh" :size="16" /> Refresh
      </button>
    </PageHead>

    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted" style="margin:0">Loading reviews…</p>
    </div>

    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="alert" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load reviews</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="star"    tint="gold"   label="Average rating" :value="summary.average ? summary.average.toFixed(2) : '—'" delta="across all products" :up="true" />
        <StatCard icon="receipt" tint="blue"   label="Total reviews"  :value="String(summary.total)"    delta="all time"           :up="true" />
        <StatCard icon="check"   tint="green"  label="Verified"       :value="String(summary.verified)" delta="purchase-verified"  :up="true" />
        <StatCard icon="layers"  tint="violet" label="Products rated" :value="String(productCount)"     delta="on this page"       :up="true" />
      </div>

      <div class="rv-layout">
        <!-- Rating summary -->
        <div class="card card-pad">
          <div class="card-head" style="margin-bottom:14px"><h3>Rating breakdown</h3></div>

          <div class="rv-score">
            <div class="rv-score-num">{{ summary.average ? summary.average.toFixed(1) : '0.0' }}</div>
            <div>
              <div class="rv-stars">
                <AppIcon
                  v-for="(on, i) in stars(summary.average)"
                  :key="i"
                  name="star"
                  :size="15"
                  :style="{ color: on ? '#F59E0B' : 'var(--muted-3)' }"
                />
              </div>
              <div class="muted" style="font-size:12.5px;margin-top:3px">
                {{ summary.total }} review{{ summary.total === 1 ? '' : 's' }}
              </div>
            </div>
          </div>

          <div class="rv-bars">
            <button
              v-for="star in [5, 4, 3, 2, 1]"
              :key="star"
              class="rv-bar-row"
              :class="{ 'rv-bar-row--on': ratingFilter === star }"
              :title="`Filter ${star}-star reviews`"
              @click="starFilter(star)"
            >
              <span class="rv-bar-label">{{ star }}★</span>
              <span class="bar"><span :style="{ width: `${distributionPercent(summary.distribution[star - 1] ?? 0)}%` }" /></span>
              <span class="rv-bar-count">{{ summary.distribution[star - 1] ?? 0 }}</span>
            </button>
          </div>

          <button
            v-if="ratingFilter"
            class="btn btn-ghost btn-sm"
            style="margin-top:12px;width:100%;justify-content:center"
            @click="starFilter(ratingFilter)"
          >
            Clear {{ ratingFilter }}★ filter
          </button>
        </div>

        <!-- Review list -->
        <div class="card card-pad">
          <div class="card-head" style="margin-bottom:14px">
            <h3>
              Customer reviews
              <span class="muted" style="font-size:13px;font-weight:600;margin-left:6px">({{ total }})</span>
            </h3>
            <span v-if="ratingFilter" class="badge b-pending no-dot">{{ ratingFilter }}★ only</span>
          </div>

          <div v-if="reviews.length === 0" class="empty">
            <div class="empty-icon"><AppIcon name="star" :size="26" /></div>
            <h4>{{ ratingFilter ? 'No reviews with this rating' : 'No reviews yet' }}</h4>
            <p>{{ ratingFilter ? 'Try a different star rating.' : 'Reviews appear here once customers rate your products.' }}</p>
          </div>

          <template v-else>
            <div class="rv-list">
              <div v-for="r in reviews" :key="r.id" class="rv-item">
                <div class="rv-avatar">{{ initialsOf(r) }}</div>
                <div style="flex:1;min-width:0">
                  <div class="between" style="gap:10px;flex-wrap:wrap">
                    <div class="center" style="gap:8px">
                      <span class="cell-strong">{{ authorOf(r) }}</span>
                      <span v-if="r.isVerified" class="badge b-active no-dot" style="font-size:11px">Verified purchase</span>
                    </div>
                    <span class="muted" style="font-size:12px">{{ dateLabel(r.createdAt) }}</span>
                  </div>

                  <div class="center" style="gap:2px;margin:4px 0 6px">
                    <AppIcon
                      v-for="(on, i) in stars(r.rating)"
                      :key="i"
                      name="star"
                      :size="13"
                      :style="{ color: on ? '#F59E0B' : 'var(--muted-3)' }"
                    />
                    <span class="muted" style="font-size:11.5px;margin-left:5px">{{ r.rating }}/5</span>
                  </div>

                  <div v-if="r.title" class="cell-strong" style="font-size:13.5px">{{ r.title }}</div>
                  <p v-if="r.body" class="rv-body">{{ r.body }}</p>

                  <div class="center" style="gap:10px;margin-top:8px;flex-wrap:wrap">
                    <span v-if="r.product" class="rv-chip">
                      <AppIcon name="box" :size="12" /> {{ r.product.name }}
                    </span>
                    <span class="muted" style="font-size:11.5px">{{ r.helpfulCount }} found this helpful</span>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="totalPages > 1" class="between" style="margin-top:16px">
              <button class="btn btn-ghost btn-sm" :disabled="page <= 1" @click="prevPage">Previous</button>
              <span class="muted" style="font-size:12.5px">Page {{ page }} of {{ totalPages }}</span>
              <button class="btn btn-ghost btn-sm" :disabled="page >= totalPages" @click="nextPage">Next</button>
            </div>
          </template>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner {
  width: 36px; height: 36px; border: 3px solid var(--border);
  border-top-color: var(--accent); border-radius: 50%;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg) } }

.rv-layout { display: grid; grid-template-columns: 320px 1fr; gap: var(--gap); align-items: start; }

.rv-score { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.rv-score-num {
  font-family: var(--font-head); font-size: 40px; font-weight: 800;
  color: var(--ink); line-height: 1; letter-spacing: -.03em;
}
.rv-stars { display: flex; gap: 2px; }

.rv-bars { display: flex; flex-direction: column; gap: 8px; }
.rv-bar-row {
  display: flex; align-items: center; gap: 10px; width: 100%;
  background: none; border: 1px solid transparent; border-radius: 8px;
  padding: 4px 6px; cursor: pointer; font-family: inherit; transition: all .15s;
}
.rv-bar-row:hover { background: var(--surface-2); }
.rv-bar-row--on { border-color: var(--accent); background: var(--green-50); }
.rv-bar-label { font-size: 12px; font-weight: 700; color: var(--ink-2); width: 26px; text-align: left; }
.rv-bar-row .bar { flex: 1; }
.rv-bar-count { font-size: 12px; font-weight: 600; color: var(--muted); width: 28px; text-align: right; }

.rv-list { display: flex; flex-direction: column; }
.rv-item {
  display: flex; gap: 13px; padding: 16px 0;
  border-bottom: 1px solid var(--border-3);
}
.rv-item:last-child { border-bottom: none; }
.rv-avatar {
  width: 38px; height: 38px; flex: 0 0 38px; border-radius: 50%;
  display: grid; place-items: center; background: var(--surface-3);
  color: var(--ink-2); font-weight: 800; font-size: 13px;
}
.rv-body { font-size: 13.5px; line-height: 1.6; color: var(--ink-2); margin: 4px 0 0; white-space: pre-wrap; }
.rv-chip {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 11.5px; font-weight: 600; color: var(--muted);
  background: var(--surface-2); border: 1px solid var(--border-3);
  padding: 2px 8px; border-radius: 6px;
}

@media (max-width: 960px) {
  .rv-layout { grid-template-columns: 1fr; }
}
</style>
