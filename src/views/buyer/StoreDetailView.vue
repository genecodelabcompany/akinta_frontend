<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CurrencyKey } from '@/composables/useCurrency'
import { BuyerStoreKey } from '@/composables/buyerKeys'
import { storesService } from '@/services/stores'
import { mapProduct, type MappedProduct, type ApiProduct } from '@/services/public'
import { reviewsService, type ApiReview } from '@/services/reviews'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const route      = useRoute()
const router     = useRouter()
const currency   = inject(CurrencyKey)!
const fmt        = computed(() => currency.fmt.value)
const buyerStore = inject(BuyerStoreKey)!

const TINTS_LIST = ['slate', 'green', 'blue', 'gold', 'violet', 'rose', 'teal']
function nameToTint(name: string) { return TINTS_LIST[name.charCodeAt(0) % TINTS_LIST.length] }

interface DisplayStore {
  id: string; name: string; tint: string; cat: string
  followers: string; joined: string; rating: number
  reviews: number; description: string; phone: string
  sellerUserId?: string
}

interface DisplayReview {
  author: string
  rating: number
  text: string
  date: string
  verified: boolean
  helpful: number
  reviewId: string
  productName: string
}

const store         = ref<DisplayStore | null>(null)
const storeProducts = ref<MappedProduct[]>([])
const reviews       = ref<DisplayReview[]>([])
const loading       = ref(true)
const notFound      = ref(false)

// ── Review submission ──────────────────────────────────────────────────────
const showReviewForm = ref(false)
const reviewProduct  = ref('')
const reviewRating   = ref(5)
const reviewTitle    = ref('')
const reviewBody     = ref('')
const submittingReview = ref(false)
const reviewSubmitted  = ref(false)

const selectedProductId = ref('')

function openReviewPopup(productId: string, productName: string) {
  selectedProductId.value = productId
  reviewProduct.value = productName
  reviewRating.value = 5
  reviewTitle.value = ''
  reviewBody.value = ''
  reviewSubmitted.value = false
  showReviewForm.value = true
}

async function submitReview() {
  if (!selectedProductId.value || submittingReview.value) return
  submittingReview.value = true
  try {
    await reviewsService.createReview({
      productId: selectedProductId.value,
      rating: reviewRating.value,
      title: reviewTitle.value || undefined,
      body: reviewBody.value || undefined,
    })
    reviewSubmitted.value = true
    // Refresh reviews and product ratings
    await fetchReviews()
    // Also re-fetch store data to get updated rating/reviewCount
    try {
      const slugOrId = route.params.id as string
      const raw: any = await storesService.get(slugOrId)
      if (raw && store.value) {
        store.value.rating = raw.rating ? Number(raw.rating) : store.value.rating
        store.value.reviews = raw.reviewCount ? Number(raw.reviewCount) : store.value.reviews
        // Update product ratings from store API too
        const rawProducts: ApiProduct[] = raw.products ?? []
        storeProducts.value = rawProducts.map(p => ({
          ...mapProduct({ ...p, store: { name: raw.name, slug: raw.slug } }),
        }))
      }
    } catch { /* rating refresh is best-effort */ }
  } catch (e: any) {
    console.error('Failed to submit review', e)
    alert(e?.response?.data?.message ?? 'Failed to submit review')
  } finally {
    submittingReview.value = false
  }
}

onMounted(async () => {
  try {
    const slugOrId = route.params.id as string
    const raw: any = await storesService.get(slugOrId)
    if (!raw) { notFound.value = true; return }

    const tint = nameToTint(raw.name)
    const joined = raw.createdAt
      ? new Date(raw.createdAt).getFullYear().toString()
      : ''

    store.value = {
      id: raw.id,
      name: raw.name,
      tint,
      cat: raw.category?.name ?? 'General',
      followers: raw.isVerified ? 'Verified ✓' : '—',
      joined,
      rating: raw.rating ? Number(raw.rating) : 0,
      reviews: raw.reviewCount ? Number(raw.reviewCount) : 0,
      description: raw.description ?? 'KINTA verified seller.',
      phone: raw.whatsappNumber ?? '',
      sellerUserId: raw.sellerProfile?.userId ?? undefined,
    }

    const rawProducts: ApiProduct[] = raw.products ?? []
    storeProducts.value = rawProducts.map(p => ({
      ...mapProduct({ ...p, store: { name: raw.name, slug: raw.slug } }),
    }))

    await fetchReviews()
  } catch (e: any) {
    if (e?.response?.status === 404) notFound.value = true
    else notFound.value = true
  } finally {
    loading.value = false
  }
})

async function fetchReviews() {
  try {
    const productIds = storeProducts.value.map(p => p.id)
    if (productIds.length === 0) return

    const allReviews: DisplayReview[] = []
    for (const pid of productIds.slice(0, 6)) {
      try {
        const res = await reviewsService.getProductReviews(pid, 1, 5)
        // Guard against a shape change — iterating a non-array used to throw and
        // silently empty the whole reviews section.
        const items = Array.isArray(res.items) ? res.items : []
        for (const r of items) {
          allReviews.push({
            author: `${r.user?.firstName ?? ''} ${r.user?.lastName ?? ''}`.trim() || 'Buyer',
            rating: r.rating,
            text: r.body || r.title || '',
            date: new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
            verified: r.isVerified,
            helpful: r.helpfulCount,
            reviewId: r.id,
            productName: storeProducts.value.find(p => p.id === r.productId)?.name ?? '',
          })
        }
      } catch (err) {
        console.warn('[StoreDetail] reviews fetch failed for product', pid, err)
      }
    }
    reviews.value = allReviews.sort((a, b) => b.helpful - a.helpful).slice(0, 10)
    // Only override the store's own reviewCount when the product-level fetch found
    // more than the store aggregate reports.
    if (store.value && allReviews.length > store.value.reviews) {
      store.value.reviews = allReviews.length
    }
  } catch (err) {
    console.warn('[StoreDetail] reviews section unavailable', err)
  }
}

function addToCart(p: MappedProduct) {
  buyerStore.addToCart(p as any, 1)
}

const TINT_BG: Record<string, [string, string]> = {
  blue:   ['#dbeafe', '#1d4ed8'],
  rose:   ['#fce7f3', '#be185d'],
  green:  ['#dcfce7', '#15803d'],
  gold:   ['#fef9c3', '#92400e'],
  violet: ['#ede9fe', '#6d28d9'],
  teal:   ['#ccfbf1', '#0f766e'],
  slate:  ['#f1f5f9', '#475569'],
}

const searchQ = ref('')

const displayedProducts = computed(() => {
  let list = storeProducts.value
  if (searchQ.value) list = list.filter(p => p.name.toLowerCase().includes(searchQ.value.toLowerCase()))
  return list
})

function messageStore() {
  const sellerId = (store.value as any).sellerUserId
  router.push({
    path: '/buyer/messages',
    query: {
      store: store.value?.name,
      ...(sellerId ? { userId: sellerId, title: `Chat with ${store.value?.name}` } : {}),
    },
  })
}

function openWhatsApp() {
  if (store.value?.phone) {
    window.open(`https://wa.me/${store.value.phone}`, '_blank')
  }
}

function stars(n: number) { return Array.from({ length: 5 }, (_, i) => i < n) }
</script>

<template>
  <div class="view-anim">

    <!-- Not found -->
    <div v-if="!store && !loading" class="empty" style="padding:80px 0">
      <div class="empty-icon"><AppIcon name="bag" :size="32" /></div>
      <h4>Store not found</h4>
      <button class="btn btn-ghost" @click="router.back()">Go back</button>
    </div>

    <!-- Loading -->
    <div v-else-if="loading" class="empty" style="padding:80px 0">
      <div class="empty-icon"><AppIcon name="sparkles" :size="28" /></div>
      <p>Loading store...</p>
    </div>

    <template v-else>
      <!-- ── Store banner ─────────────────────────────────────────────────── -->
      <div
        class="sd-banner"
        :style="{
          background: `linear-gradient(135deg, ${TINT_BG[store.tint]?.[0] ?? '#f1f5f9'} 0%, ${TINT_BG[store.tint]?.[0] ?? '#e2e8f0'}66 100%)`
        }"
      >
        <!-- Back -->
        <button class="icon-btn sd-back" @click="router.back()">
          <AppIcon name="arrow-left" :size="18" />
        </button>

        <!-- Avatar + meta -->
        <div class="sd-banner-inner">
          <div
            class="sd-avatar"
            :style="{ background: TINT_BG[store.tint]?.[0], color: TINT_BG[store.tint]?.[1] }"
          >
            {{ store.name.split(' ').map(w => w[0]).slice(0, 2).join('') }}
          </div>

          <div class="sd-banner-info">
            <div class="sd-store-name">{{ store.name }}</div>
            <div class="sd-store-meta">
              <span class="sd-cat-pill">{{ store.cat }}</span>
              <span class="sd-dot" />
              <span>{{ store.followers }} followers</span>
              <span class="sd-dot" />
              <span>Since {{ store.joined }}</span>
            </div>
            <div class="sd-rating-row">
              <span v-for="(on, i) in stars(Math.round(store.rating))" :key="i">
                <AppIcon name="star" :size="14" :style="{ color: on ? '#F59E0B' : 'var(--border)' }" />
              </span>
              <span class="sd-rating-val">{{ store.rating }}</span>
              <span class="sd-rating-count">({{ store.reviews }} reviews)</span>
            </div>
          </div>

          <!-- CTA buttons -->
          <div class="sd-ctas">
            <button class="btn btn-primary" @click="messageStore">
              <AppIcon name="whatsapp" :size="15" /> Message seller
            </button>
            <button class="btn btn-ghost sd-wa-btn" @click="openWhatsApp" title="Open WhatsApp chat">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="#25D366">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              WhatsApp
            </button>
          </div>
        </div>
      </div>

      <!-- ── Stats row ──────────────────────────────────────────────────────── -->
      <div class="sd-stats">
        <div class="sd-stat">
          <div class="sd-stat-val">{{ storeProducts.length }}</div>
          <div class="sd-stat-lbl">Products</div>
        </div>
        <div class="sd-stat-div" />
        <div class="sd-stat">
          <div class="sd-stat-val">{{ store.followers }}</div>
          <div class="sd-stat-lbl">Followers</div>
        </div>
        <div class="sd-stat-div" />
        <div class="sd-stat">
          <div class="sd-stat-val">{{ store.rating }}</div>
          <div class="sd-stat-lbl">Rating</div>
        </div>
        <div class="sd-stat-div" />
        <div class="sd-stat">
          <div class="sd-stat-val">{{ store.reviews }}</div>
          <div class="sd-stat-lbl">Reviews</div>
        </div>
      </div>

      <!-- ── Description ────────────────────────────────────────────────────── -->
      <div class="card card-pad sd-desc-card">
        <p class="sd-desc">{{ store.description }}</p>
        <div class="center gap8 sd-verified">
          <AppIcon name="shield" :size="14" style="color:var(--accent)" />
          <span>Verified KINTA seller · Escrow protected purchases</span>
        </div>
      </div>

      <!-- ── Products ───────────────────────────────────────────────────────── -->
      <div class="card card-pad" style="margin-top:var(--gap)">
        <div class="sd-prod-head">
          <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ink)">Products</h3>
          <div class="search" style="min-width:220px">
            <AppIcon name="search" :size="15" />
            <input v-model="searchQ" placeholder="Search products…" />
          </div>
        </div>

        <div v-if="displayedProducts.length > 0" class="sd-products">
          <div
            v-for="p in displayedProducts"
            :key="p.id"
            class="sd-prod-card"
          >
            <div
              class="sd-prod-thumb"
              :style="{ background: TINT_BG[p.tint]?.[0] ?? '#f1f5f9' }"
            >
              <img
                v-if="p.image"
                :src="p.image"
                :alt="p.name"
                style="width:100%;height:100%;object-fit:cover"
                loading="lazy"
              />
              <AppTile v-else :icon="p.icon" :tint="p.tint" :size="44" :radius="12" />
            </div>
            <div class="sd-prod-info">
              <div class="sd-prod-name">{{ p.name }}</div>
              <div class="sd-prod-price">
                <span class="sd-price-now">{{ fmt(p.price) }}</span>
                <span v-if="p.was" class="sd-price-was">{{ fmt(p.was) }}</span>
                <span v-if="p.off" class="sd-off-badge">-{{ p.off }}%</span>
              </div>
              <div class="sd-prod-foot">
                <span class="sd-prod-rating">
                  <AppIcon name="star" :size="11" style="color:#F59E0B" />
                  {{ p.rating }} · {{ p.sold }} sold
                </span>
                <button class="btn btn-ghost btn-sm" style="margin-left:8px;font-size:11px;gap:4px" @click.stop="openReviewPopup(p.id, p.name)">
                  <AppIcon name="star" :size="11" /> Review
                </button>
              </div>
            </div>
            <button class="btn btn-primary btn-sm sd-add-btn" @click="addToCart(p)">Add to cart</button>
          </div>
        </div>

        <div v-else class="empty" style="padding:32px 0">
          <div class="empty-icon"><AppIcon name="layers" :size="22" /></div>
          <p>No products match your search.</p>
        </div>
      </div>

      <!-- ── Reviews ────────────────────────────────────────────────────────── -->
      <div class="card card-pad" style="margin-top:var(--gap)">
        <h3 style="margin:0 0 18px;font-size:16px;font-weight:800;color:var(--ink)">
          Customer Reviews
          <span style="font-size:13px;font-weight:600;color:var(--muted);margin-left:6px">({{ reviews.length }})</span>
        </h3>

        <div v-if="reviews.length > 0" class="sd-reviews">
          <div v-for="(r, i) in reviews" :key="i" class="sd-review">
            <div class="sd-review-head">
              <div class="sd-reviewer-av">{{ r.author[0] }}</div>
              <div>
                <div class="sd-reviewer-name">
                  {{ r.author }}
                  <span v-if="r.verified" class="sd-verified-badge" title="Verified purchase">
                    <AppIcon name="check" :size="10" style="color:var(--accent)" />
                    Verified
                  </span>
                </div>
                <div class="sd-stars">
                  <AppIcon
                    v-for="(on, si) in stars(r.rating)"
                    :key="si"
                    name="star"
                    :size="12"
                    :style="{ color: on ? '#F59E0B' : 'var(--border)' }"
                  />
                </div>
              </div>
              <span class="sd-review-date">{{ r.date }}</span>
            </div>
            <p class="sd-review-text">{{ r.text }}</p>
            <div v-if="r.productName" class="sd-review-product">
              <AppIcon name="box" :size="11" style="color:var(--muted-2)" />
              {{ r.productName }}
            </div>
          </div>
        </div>

        <div v-else class="empty" style="padding:24px 0">
          <p style="color:var(--muted);font-size:13.5px">No reviews yet. Be the first to review a product!</p>
        </div>
      </div>

    </template>

    <!-- ── Review Popup / Modal ─────────────────────────────────────────────── -->
    <Teleport to="body">
      <div v-if="showReviewForm" class="review-overlay" @click.self="showReviewForm = false">
        <div class="review-modal">
          <div class="review-modal-head">
            <h3>{{ reviewSubmitted ? 'Thanks!' : 'Write a Review' }}</h3>
            <button class="icon-btn" @click="showReviewForm = false"><AppIcon name="x" :size="18" /></button>
          </div>

          <template v-if="reviewSubmitted">
            <div style="text-align:center;padding:24px 0">
              <div style="width:56px;height:56px;border-radius:50%;background:var(--green-50);display:grid;place-items:center;margin:0 auto 12px">
                <AppIcon name="check" :size="24" style="color:var(--accent)" />
              </div>
              <p style="font-weight:600;color:var(--ink);margin:0 0 4px">Review submitted!</p>
              <p class="muted" style="font-size:13px;margin:0">Your feedback helps the community.</p>
              <button class="btn btn-primary btn-sm" style="margin-top:16px" @click="showReviewForm = false">Done</button>
            </div>
          </template>

          <template v-else>
            <div class="review-modal-body">
              <div class="form-group">
                <label class="form-label">Product</label>
                <div style="font-weight:600;color:var(--ink);font-size:14px">{{ reviewProduct }}</div>
              </div>

              <div class="form-group">
                <label class="form-label">Rating</label>
                <div class="review-stars-input">
                  <button
                    v-for="n in 5"
                    :key="n"
                    class="review-star-btn"
                    @click="reviewRating = n"
                  >
                    <AppIcon
                      name="star"
                      :size="28"
                      :style="{ color: n <= reviewRating ? '#F59E0B' : 'var(--border)', fill: n <= reviewRating ? '#F59E0B' : 'none' }"
                    />
                  </button>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Title (optional)</label>
                <input v-model="reviewTitle" class="form-input" placeholder="Summarize your experience" />
              </div>

              <div class="form-group">
                <label class="form-label">Review</label>
                <textarea v-model="reviewBody" class="form-input" rows="4" placeholder="What did you like or dislike about this product?" style="resize:vertical" />
              </div>

              <button
                class="btn btn-primary"
                style="width:100%;justify-content:center"
                :disabled="!reviewRating || submittingReview"
                @click="submitReview"
              >
                <AppIcon v-if="submittingReview" name="sparkles" :size="15" />
                <AppIcon v-else name="check" :size="15" />
                {{ submittingReview ? 'Submitting…' : 'Submit Review' }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
/* ── Banner ──────────────────────────────────────────────────────────────── */
.sd-banner {
  border-radius: var(--r-xl);
  padding: 28px 28px 24px;
  position: relative;
  margin-bottom: var(--gap);
  border: 1px solid var(--border-3);
}

.sd-back {
  position: absolute;
  top: 16px;
  left: 16px;
}

.sd-banner-inner {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.sd-avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  flex: 0 0 72px;
  display: grid;
  place-items: center;
  font-size: 22px;
  font-weight: 900;
  font-family: var(--font-head);
  border: 3px solid rgba(255,255,255,.8);
  box-shadow: 0 4px 16px rgba(0,0,0,.1);
}

.sd-banner-info { flex: 1; min-width: 0; }

.sd-store-name {
  font-size: 22px;
  font-weight: 900;
  color: var(--ink);
  font-family: var(--font-head);
  letter-spacing: -.03em;
  margin-bottom: 6px;
}

.sd-store-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.sd-cat-pill {
  background: rgba(255,255,255,.7);
  padding: 2px 10px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 12px;
  color: var(--ink-2);
}

.sd-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--muted-2); display: inline-block; }

.sd-rating-row {
  display: flex;
  align-items: center;
  gap: 3px;
}

.sd-rating-val { font-size: 14px; font-weight: 800; color: var(--ink); margin-left: 4px; }
.sd-rating-count { font-size: 12.5px; color: var(--muted); margin-left: 2px; }

.sd-ctas {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-left: auto;
}

.sd-wa-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  border-color: #25D366;
  color: #15803d;
}
.sd-wa-btn:hover { background: #dcfce7; border-color: #25D366; }

/* ── Stats ───────────────────────────────────────────────────────────────── */
.sd-stats {
  display: flex;
  align-items: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 18px 28px;
  gap: 24px;
  margin-bottom: var(--gap);
}

.sd-stat { flex: 1; text-align: center; }
.sd-stat-val { font-size: 20px; font-weight: 900; color: var(--ink); font-family: var(--font-head); }
.sd-stat-lbl { font-size: 12px; color: var(--muted); font-weight: 600; margin-top: 2px; }
.sd-stat-div { width: 1px; height: 36px; background: var(--border); }

/* ── Description ─────────────────────────────────────────────────────────── */
.sd-desc-card { margin-bottom: var(--gap); }
.sd-desc { font-size: 14px; color: var(--muted); line-height: 1.65; margin: 0 0 12px; }
.sd-verified { font-size: 12.5px; color: var(--muted); font-weight: 600; }

/* ── Products ────────────────────────────────────────────────────────────── */
.sd-prod-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.sd-products { display: flex; flex-direction: column; gap: 12px; }

.sd-prod-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  background: var(--surface-2);
  border-radius: var(--r-lg);
  border: 1px solid var(--border-3);
  transition: box-shadow var(--t-fast);
}
.sd-prod-card:hover { box-shadow: var(--shadow-sm); }

.sd-prod-thumb {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  flex: 0 0 64px;
  display: grid;
  place-items: center;
}

.sd-prod-info { flex: 1; min-width: 0; }
.sd-prod-name { font-size: 14px; font-weight: 700; color: var(--ink); margin-bottom: 4px; }

.sd-prod-price { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
.sd-price-now { font-size: 15px; font-weight: 900; color: var(--ink); font-family: var(--font-head); }
.sd-price-was { font-size: 12px; color: var(--muted-2); text-decoration: line-through; }
.sd-off-badge { background: #dcfce7; color: #15803d; font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 6px; }

.sd-prod-foot { display: flex; align-items: center; gap: 8px; }
.sd-prod-rating { font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 3px; font-weight: 500; }

.sd-add-btn { flex: 0 0 auto; }

/* ── Reviews ─────────────────────────────────────────────────────────────── */
.sd-reviews { display: flex; flex-direction: column; gap: 16px; }

.sd-review {
  padding: 14px 16px;
  background: var(--surface-2);
  border-radius: var(--r-lg);
  border: 1px solid var(--border-3);
}

.sd-review-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.sd-reviewer-av {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  flex: 0 0 32px;
  background: var(--green-50);
  color: var(--accent);
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 13px;
}

.sd-reviewer-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
  display: flex;
  align-items: center;
  gap: 6px;
}
.sd-verified-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10px;
  font-weight: 600;
  color: var(--accent);
  background: var(--green-50);
  padding: 1px 6px;
  border-radius: 5px;
}
.sd-stars { display: flex; gap: 2px; margin-top: 2px; }
.sd-review-date { margin-left: auto; font-size: 12px; color: var(--muted-2); }
.sd-review-text { font-size: 13.5px; color: var(--muted); line-height: 1.6; margin: 0 0 6px; }
.sd-review-product {
  font-size: 11px;
  color: var(--muted-2);
  display: flex;
  align-items: center;
  gap: 4px;
}

/* ── Review Modal ────────────────────────────────────────────────────────── */
.review-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.4);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 20px;
}

.review-modal {
  background: var(--surface);
  border-radius: var(--r-xl);
  width: 100%;
  max-width: 480px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.review-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
}

.review-modal-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}

.review-modal-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.review-stars-input {
  display: flex;
  gap: 4px;
}

.review-star-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  transition: transform var(--t-fast);
}
.review-star-btn:hover { transform: scale(1.15); }

@media (max-width: 640px) {
  .sd-banner { padding: 20px 16px; }
  .sd-banner-inner { flex-direction: column; align-items: flex-start; }
  .sd-ctas { margin-left: 0; width: 100%; }
  .sd-ctas .btn { flex: 1; justify-content: center; }
  .sd-stats { gap: 12px; padding: 14px 16px; }
  .sd-stat-val { font-size: 17px; }
}
</style>