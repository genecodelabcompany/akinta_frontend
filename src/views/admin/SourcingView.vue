<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type SourcingRequest } from '@/services/admin'
import {
  sourcingService, elimConfigured, sourcingErrorMessage,
  type SourcingPlatform, type SourcingProduct, type SourcingSort,
} from '@/services/sourcing'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import { copyToClipboard } from '@/utils/clipboard'
import api from '@/services/api'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

/* ── Currency & landed-cost maths ─────────────────────────────────────────── */

// 1 CNY ≈ 2.05 GHS — override with VITE_CNY_TO_GHS
const CNY_TO_GHS = Number(import.meta.env.VITE_CNY_TO_GHS) || 2.05
function cnyToGhs(cny: number) { return fmt.value(+(cny * CNY_TO_GHS).toFixed(2)) }
function fmtCny(n: number)      { return `¥${n.toLocaleString()}` }

/** Landed cost per unit: 20% import duty on product cost + ~1.2 GHS/unit sea freight. */
function landedUnit(cny: number) { return cny * CNY_TO_GHS * 1.2 + 1.2 }

/** Gross margin if the item is resold at 2.2× the product cost. */
function marginPct(cny: number) {
  const resale = cny * CNY_TO_GHS * 2.2
  if (resale <= 0) return 0
  return Math.round((resale - landedUnit(cny)) / resale * 100)
}

/* ── Toast ────────────────────────────────────────────────────────────────── */

const toast = ref<{ visible: boolean; text: string; kind: 'ok' | 'err'; _t?: ReturnType<typeof setTimeout> }>(
  { visible: false, text: '', kind: 'ok' },
)
function notify(text: string, kind: 'ok' | 'err' = 'ok') {
  clearTimeout(toast.value._t)
  toast.value = { visible: true, text, kind, _t: setTimeout(() => { toast.value.visible = false }, 3600) }
}

/* ── Tabs ─────────────────────────────────────────────────────────────────── */

const tab = ref<'requests' | 'catalog'>('requests')

/* ══ Sourcing requests ══════════════════════════════════════════════════════ */

const loading  = ref(true)
const error    = ref('')
const requests = ref<SourcingRequest[]>([])

/** Per-request in-flight action, so each row shows its own spinner state. */
const busy = ref<Record<string, 'match' | 'close'>>({})

const search       = ref('')
const statusFilter = ref<'all' | 'open' | 'matched' | 'closed'>('all')
const selected     = ref<SourcingRequest | null>(null)

const REQUEST_FILTERS: Array<{ value: 'all' | 'open' | 'matched' | 'closed'; label: string }> = [
  { value: 'all',     label: 'All'     },
  { value: 'open',    label: 'Open'    },
  { value: 'matched', label: 'Matched' },
  { value: 'closed',  label: 'Closed'  },
]

const stats = computed(() => ({
  total:   requests.value.length,
  open:    requests.value.filter(r => r.status === 'open').length,
  matched: requests.value.filter(r => r.status === 'matched').length,
  closed:  requests.value.filter(r => r.status === 'closed').length,
}))

const filteredRequests = computed(() => {
  let list = requests.value
  if (statusFilter.value !== 'all') list = list.filter(r => r.status === statusFilter.value)
  const q = search.value.trim().toLowerCase()
  if (q) {
    list = list.filter(r => {
      const name = `${r.user?.firstName ?? ''} ${r.user?.lastName ?? ''}`.toLowerCase()
      return r.id.toLowerCase().includes(q)
        || name.includes(q)
        || (r.user?.email ?? '').toLowerCase().includes(q)
    })
  }
  return list
})

function fullName(r: SourcingRequest): string {
  const n = `${r.user?.firstName ?? ''} ${r.user?.lastName ?? ''}`.trim()
  return n || 'Unknown buyer'
}

function statusLabel(status: string): string {
  if (!status) return '—'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

function dateLabel(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Best-effort label for the loosely-typed `matches` payload from the API. */
function matchTitle(m: any, i: number): string {
  return m?.productName || m?.name || m?.title || m?.supplierName || m?.supplier || `Match #${i + 1}`
}
function matchSub(m: any): string {
  const bits: string[] = []
  if (m?.supplierName) bits.push(String(m.supplierName))
  if (m?.storeName)    bits.push(String(m.storeName))
  if (m?.city)         bits.push(String(m.city))
  if (m?.price != null) bits.push(`¥${m.price}`)
  if (m?.status)       bits.push(statusLabel(String(m.status)))
  return bits.length ? bits.join(' · ') : 'Supplier matched'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    requests.value = await adminService.getSourcing()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load sourcing requests'
  } finally {
    loading.value = false
  }
}

async function match(r: SourcingRequest) {
  if (busy.value[r.id]) return
  busy.value[r.id] = 'match'
  try {
    await api.patch(`/admin/sourcing/${r.id}/match`)
    r.status = 'matched'
    notify(`Request ${r.id} matched to the best supplier.`)
  } catch (e: any) {
    notify(e?.response?.data?.message || 'Failed to match request', 'err')
  } finally {
    delete busy.value[r.id]
  }
}

async function close(r: SourcingRequest) {
  if (busy.value[r.id]) return
  busy.value[r.id] = 'close'
  try {
    await api.patch(`/admin/sourcing/${r.id}/close`)
    r.status = 'closed'
    notify(`Request ${r.id} closed.`)
  } catch (e: any) {
    notify(e?.response?.data?.message || 'Failed to close request', 'err')
  } finally {
    delete busy.value[r.id]
  }
}

function matchSelected() { if (selected.value) match(selected.value) }
function closeSelected() { if (selected.value) close(selected.value) }

/* ══ China catalogue (live 1688 + Taobao via Elim) ═════════════════════════ */

const PLATFORM_TABS = ['All', '1688', 'Taobao'] as const
type PlatformTab = typeof PLATFORM_TABS[number]

const PAGE_SIZE = 20
let reqToken = 0

const catalogQ        = ref('')
const catalogPlatform = ref<PlatformTab>('All')
const catalogSort     = ref('relevance')
const catalogItems    = ref<SourcingProduct[]>([])
const catalogLoading  = ref(false)
const catalogError    = ref('')
const catalogPage     = ref(1)
const catalogHasMore  = ref(false)
const catalogSearched = ref(false)
const detail          = ref<SourcingProduct | null>(null)

/** UI tab → API platform key (`alibaba` is 1688.com). */
function apiPlatform(t: PlatformTab): SourcingPlatform { return t === '1688' ? 'alibaba' : 'taobao' }

/** UI sort selector → API sort enum (undefined = relevance). */
const apiSort = computed<SourcingSort | undefined>(() => {
  switch (catalogSort.value) {
    case 'price_asc':  return 'PRICE_ASC'
    case 'price_desc': return 'PRICE_DESC'
    case 'sales':      return 'SALE_QTY_DESC'
    default:           return undefined
  }
})

/** Alternate 1688 and Taobao items so the "All" grid stays balanced. */
function interleave(lists: SourcingProduct[][]): SourcingProduct[] {
  const out: SourcingProduct[] = []
  const max = Math.max(0, ...lists.map(l => l.length))
  for (let i = 0; i < max; i++) for (const l of lists) if (l[i]) out.push(l[i])
  return out
}

function platformLabel(p: SourcingProduct): string { return p.platform === 'alibaba' ? '1688' : 'Taobao' }

/** Engagement metric shown on the card (units sold for 1688, stock for Taobao). */
function engagement(p: SourcingProduct): string {
  if (p.platform === 'taobao') return p.quantity != null ? `${p.quantity.toLocaleString()} in stock` : ''
  return p.salesVolume != null ? `${p.salesVolume.toLocaleString()} sold` : ''
}

async function runSearch(reset = true) {
  const q = catalogQ.value.trim()
  if (!q) {
    catalogItems.value = []
    catalogHasMore.value = false
    catalogError.value = ''
    catalogSearched.value = false
    return
  }
  if (reset) catalogPage.value = 1
  const token = ++reqToken
  catalogLoading.value  = true
  catalogError.value    = ''
  catalogSearched.value = true

  const tabs: PlatformTab[] = catalogPlatform.value === 'All' ? ['1688', 'Taobao'] : [catalogPlatform.value]
  try {
    const results = await Promise.all(tabs.map(t => sourcingService.search({
      platform: apiPlatform(t),
      q,
      page: catalogPage.value,
      size: PAGE_SIZE,
      sort: apiSort.value,
    })))
    if (token !== reqToken) return
    const items = interleave(results.map(r => r.items))
    catalogItems.value   = reset ? items : [...catalogItems.value, ...items]
    catalogHasMore.value = results.some(r => r.items.length >= PAGE_SIZE)
  } catch (e) {
    if (token !== reqToken) return
    catalogError.value = sourcingErrorMessage(e)
    if (reset) { catalogItems.value = []; catalogHasMore.value = false }
  } finally {
    if (token === reqToken) catalogLoading.value = false
  }
}

function loadMore() {
  if (catalogLoading.value || !catalogHasMore.value) return
  catalogPage.value += 1
  runSearch(false)
}

function setPlatform(p: PlatformTab) {
  catalogPlatform.value = p
  if (catalogSearched.value) runSearch(true)
}

function onSortChange() {
  if (catalogSearched.value) runSearch(true)
}

/** Open the live listing on 1688 / Taobao (falls back to a Taobao search). */
function openListing(p: SourcingProduct) {
  const url = p.link || `https://s.taobao.com/search?q=${encodeURIComponent(p.titleEn || p.title)}`
  window.open(url, '_blank', 'noopener')
}

function contactSupplier(p: SourcingProduct) {
  const text = `Hi! I'm sourcing "${p.titleEn || p.title}" (${platformLabel(p)}) for KINTA. MOQ: ${p.moq ?? 1} units. Please share your best price and lead time.`
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}

async function copyLink(p: SourcingProduct) {
  const url = p.link || `https://s.taobao.com/search?q=${encodeURIComponent(p.titleEn || p.title)}`
  // Shared helper: falls back to execCommand on non-secure origins and reports
  // the outcome instead of failing silently.
  const ok = await copyToClipboard(url)
  if (ok) notify('Listing link copied to clipboard.')
  else notify('Could not copy the link — open the listing instead.', 'err')
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <PageHead
      title="China Sourcing"
      sub="Import &amp; supplier orchestration — action buyer requests and source direct from 1688 and Taobao"
    >
      <div class="center" style="gap:10px;flex-wrap:wrap">
        <div class="seg">
          <button :class="{ on: tab === 'requests' }" @click="tab = 'requests'">
            Sourcing requests
            <span v-if="stats.open" class="seg-count">{{ stats.open }}</span>
          </button>
          <button :class="{ on: tab === 'catalog' }" @click="tab = 'catalog'">China catalogue</button>
        </div>
        <button v-if="tab === 'requests'" class="btn btn-ghost" @click="load">
          <AppIcon name="refresh" :size="16" /> Refresh
        </button>
      </div>
    </PageHead>

    <!-- ══ Requests ══════════════════════════════════════════════════════════ -->
    <template v-if="tab === 'requests'">

      <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
        <div class="spinner" />
        <p class="muted" style="margin:0">Loading sourcing requests…</p>
      </div>

      <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
        <AppIcon name="x" :size="40" style="color:#dc2626" />
        <h3 style="margin:0">Failed to load sourcing requests</h3>
        <p class="muted">{{ error }}</p>
        <button class="btn btn-primary" @click="load">Retry</button>
      </div>

      <template v-else>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
          <StatCard icon="globe"  tint="gold"   label="Total requests" :value="String(stats.total)"   delta="all time"              :up="true" />
          <StatCard icon="clock"  tint="blue"   label="Open"           :value="String(stats.open)"    delta="awaiting sourcing"     :up="true" />
          <StatCard icon="check"  tint="green"  label="Matched"        :value="String(stats.matched)" delta="supplier assigned"     :up="true" />
          <StatCard icon="layers" tint="violet" label="Closed"         :value="String(stats.closed)"  delta="completed / cancelled" :up="true" />
        </div>

        <div class="card card-pad">
          <div class="req-toolbar">
            <div class="seg">
              <button
                v-for="f in REQUEST_FILTERS"
                :key="f.value"
                :class="{ on: statusFilter === f.value }"
                @click="statusFilter = f.value"
              >{{ f.label }}</button>
            </div>
            <div class="search" style="min-width:260px;flex:1;max-width:360px">
              <AppIcon name="search" :size="17" />
              <input v-model="search" placeholder="Search request ID, buyer or email…" />
            </div>
          </div>

          <table class="tbl">
            <thead>
              <tr>
                <th>Request</th><th>Buyer</th><th>Created</th>
                <th>Status</th><th>Matches</th><th class="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in filteredRequests" :key="r.id" @click="selected = r">
                <td class="cell-strong">{{ r.id }}</td>
                <td>
                  <div class="cell-strong">{{ fullName(r) }}</div>
                  <div class="cell-mut">{{ r.user?.email || '—' }}</div>
                </td>
                <td class="muted">{{ dateLabel(r.createdAt) }}</td>
                <td><AppBadge :status="r.status" :text="statusLabel(r.status)" /></td>
                <td><span class="count-pill">{{ r.matches?.length || 0 }}</span></td>
                <td class="right">
                  <div class="center" style="gap:6px;justify-content:flex-end" @click.stop>
                    <template v-if="r.status === 'open'">
                      <button class="btn btn-primary btn-sm" :disabled="!!busy[r.id]" @click="match(r)">
                        <AppIcon name="check" :size="13" /> {{ busy[r.id] === 'match' ? 'Matching…' : 'Match' }}
                      </button>
                      <button class="btn btn-ghost btn-sm" :disabled="!!busy[r.id]" @click="close(r)">
                        {{ busy[r.id] === 'close' ? 'Closing…' : 'Close' }}
                      </button>
                    </template>
                    <button v-else class="btn btn-ghost btn-sm" @click="selected = r">
                      <AppIcon name="eye" :size="13" /> View
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="filteredRequests.length === 0">
                <td colspan="6">
                  <div class="empty">
                    <div class="empty-icon"><AppIcon name="globe" :size="26" /></div>
                    <h4>{{ requests.length ? 'No requests match this filter' : 'No sourcing requests yet' }}</h4>
                    <p>{{ requests.length ? 'Try another status or clear your search.' : 'Buyer sourcing requests will appear here for supplier matching.' }}</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </template>

    <!-- ══ China catalogue ═══════════════════════════════════════════════════ -->
    <template v-else>
      <div v-if="!elimConfigured" class="src-note">
        <AppIcon name="globe" :size="18" />
        <div>Live China catalogue is disabled — add <code>VITE_ELIM_API_KEY</code> to your <code>.env</code> to search 1688 and Taobao.</div>
      </div>
      <div v-else class="src-note">
        <AppIcon name="globe" :size="18" />
        <div>
          Live 1688 &amp; Taobao prices · 1 CNY ≈ {{ CNY_TO_GHS }} GHS · landed cost assumes 20% duty + ~GHS 1.20/unit sea freight
        </div>
      </div>

      <div class="card card-pad" style="margin-bottom:var(--gap)">
        <div class="cat-search-row">
          <div class="search" style="flex:1;min-width:260px">
            <AppIcon name="search" :size="16" />
            <input
              v-model="catalogQ"
              placeholder="Search any product in English — we translate and query 1688 + Taobao…"
              @keyup.enter="runSearch(true)"
            />
          </div>
          <div class="seg">
            <button v-for="p in PLATFORM_TABS" :key="p" :class="{ on: catalogPlatform === p }" @click="setPlatform(p)">
              {{ p === 'All' ? 'All platforms' : p }}
            </button>
          </div>
          <select class="form-input" style="width:auto;min-width:160px" v-model="catalogSort" @change="onSortChange">
            <option value="relevance">Sort: relevance</option>
            <option value="price_asc">Price: low → high</option>
            <option value="price_desc">Price: high → low</option>
            <option value="sales">Best selling</option>
          </select>
          <button class="btn btn-primary" :disabled="catalogLoading || !elimConfigured" @click="runSearch(true)">
            <AppIcon name="search" :size="15" /> {{ catalogLoading ? 'Searching…' : 'Search' }}
          </button>
        </div>
      </div>

      <div v-if="catalogError" class="src-note src-note-err">
        <AppIcon name="x" :size="18" />
        <div>{{ catalogError }}</div>
      </div>

      <div v-if="catalogLoading && catalogItems.length === 0" class="center" style="padding:70px 0;flex-direction:column;gap:16px">
        <div class="spinner" />
        <p class="muted" style="margin:0">Querying 1688 &amp; Taobao…</p>
      </div>

      <div v-else-if="!catalogSearched" class="empty">
        <div class="empty-icon"><AppIcon name="globe" :size="26" /></div>
        <h4>Search the China catalogue</h4>
        <p>Find factories and suppliers on 1688 and Taobao to fulfil buyer sourcing requests.</p>
      </div>

      <div v-else-if="catalogItems.length === 0 && !catalogLoading" class="empty">
        <div class="empty-icon"><AppIcon name="search" :size="26" /></div>
        <h4>No products found</h4>
        <p>Try a broader keyword or switch to all platforms.</p>
      </div>

      <template v-else>
        <div class="src-grid">
          <article
            v-for="p in catalogItems"
            :key="`${p.platform}-${p.id}`"
            class="src-card"
            :class="p.platform === 'alibaba' ? 'src-card-1688' : 'src-card-taobao'"
          >
            <div class="src-thumb">
              <img
                v-if="p.imgUrl"
                :src="p.imgUrl"
                :alt="p.titleEn || p.title"
                loading="lazy"
                referrerpolicy="no-referrer"
              />
              <AppTile v-else icon="box" tint="slate" :size="52" :radius="14" />
              <span class="src-plat" :class="p.platform === 'alibaba' ? 'plat-1688' : 'plat-taobao'">{{ platformLabel(p) }}</span>
            </div>

            <div class="src-body">
              <div class="src-name">{{ p.titleEn || p.title }}</div>
              <div v-if="p.titleEn && p.title !== p.titleEn" class="src-cn">{{ p.title }}</div>

              <div class="src-sup">
                <AppIcon name="bag" :size="13" />
                <span class="src-sup-name">{{ p.sellerName || 'Unknown supplier' }}</span>
                <span v-if="p.verified" class="src-verified">Verified</span>
              </div>

              <div class="src-meta">
                <span>MOQ {{ p.moq ?? 1 }}</span>
                <span v-if="p.shippingOrigin">· {{ p.shippingOrigin }}</span>
                <span v-if="engagement(p)">· {{ engagement(p) }}</span>
              </div>

              <div class="src-price-row">
                <div>
                  <div class="src-price">{{ fmtCny(p.cnyPrice ?? 0) }}</div>
                  <div class="src-price-sub">{{ cnyToGhs(p.cnyPrice ?? 0) }} · landed {{ cnyToGhs(landedUnit(p.cnyPrice ?? 0)) }}</div>
                </div>
                <div class="src-margin">{{ marginPct(p.cnyPrice ?? 0) }}%<span>margin</span></div>
              </div>

              <div class="src-actions">
                <button class="btn btn-ghost btn-sm" @click="detail = p">
                  <AppIcon name="eye" :size="13" /> Details
                </button>
                <button class="btn btn-primary btn-sm" @click="openListing(p)">
                  <AppIcon name="external" :size="13" /> Open listing
                </button>
              </div>
            </div>
          </article>
        </div>

        <div class="center" style="justify-content:center;margin-top:22px">
          <button v-if="catalogHasMore" class="btn btn-ghost" :disabled="catalogLoading" @click="loadMore">
            {{ catalogLoading ? 'Loading…' : 'Load more' }}
          </button>
          <span v-else class="muted" style="font-size:13px">{{ catalogItems.length }} results</span>
        </div>
      </template>
    </template>

    <!-- ══ Request detail drawer ═════════════════════════════════════════════ -->
    <div class="drawer-scrim" :class="{ open: !!selected }" @click="selected = null" />
    <div class="drawer" :class="{ open: !!selected }">
      <template v-if="selected">
        <div class="drawer-head">
          <div>
            <h3 style="font-size:19px;margin:0">{{ selected.id }}</h3>
            <p class="muted" style="font-size:13px;margin:4px 0 0">Created {{ dateLabel(selected.createdAt) }}</p>
          </div>
          <button class="icon-btn" @click="selected = null"><AppIcon name="x" /></button>
        </div>

        <div class="drawer-body">
          <div class="req-block">
            <AppTile icon="users" tint="blue" :size="44" :radius="12" />
            <div style="min-width:0">
              <div class="cell-strong">{{ fullName(selected) }}</div>
              <div class="cell-mut">{{ selected.user?.email || '—' }}</div>
            </div>
          </div>

          <div class="req-row">
            <span>Status</span>
            <AppBadge :status="selected.status" :text="statusLabel(selected.status)" />
          </div>
          <div class="req-row">
            <span>Matched suppliers</span>
            <strong>{{ selected.matches?.length || 0 }}</strong>
          </div>

          <h4 style="font-size:14px;margin:22px 0 10px">Supplier matches</h4>
          <div v-if="selected.matches?.length" style="display:flex;flex-direction:column;gap:10px">
            <div v-for="(m, i) in selected.matches" :key="i" class="req-block" style="padding:12px 14px">
              <AppTile icon="box" tint="green" :size="38" :radius="10" />
              <div style="min-width:0">
                <div class="cell-strong">{{ matchTitle(m, i) }}</div>
                <div class="cell-mut">{{ matchSub(m) }}</div>
              </div>
            </div>
          </div>
          <div v-else class="muted" style="font-size:13px">No suppliers matched yet.</div>

          <div v-if="selected.status === 'open'" style="display:flex;gap:10px;margin-top:24px">
            <button class="btn btn-primary" style="flex:1;justify-content:center" :disabled="!!busy[selected.id]" @click="matchSelected">
              <AppIcon name="check" :size="15" /> {{ busy[selected.id] === 'match' ? 'Matching…' : 'Match supplier' }}
            </button>
            <button class="btn btn-ghost" style="flex:1;justify-content:center" :disabled="!!busy[selected.id]" @click="closeSelected">
              {{ busy[selected.id] === 'close' ? 'Closing…' : 'Close request' }}
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- ══ China product detail ══════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="detail">
        <div class="modal-scrim" @click="detail = null" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:520px;width:100%">
            <div class="between" style="margin-bottom:18px;align-items:flex-start">
              <div class="center" style="gap:12px;min-width:0">
                <img v-if="detail.imgUrl" :src="detail.imgUrl" class="det-img" referrerpolicy="no-referrer" />
                <AppTile v-else icon="box" tint="slate" :size="52" :radius="14" />
                <div style="min-width:0">
                  <div class="cell-strong" style="font-size:15px;line-height:1.35">{{ detail.titleEn || detail.title }}</div>
                  <span class="src-plat" :class="detail.platform === 'alibaba' ? 'plat-1688' : 'plat-taobao'" style="margin-top:6px">{{ platformLabel(detail) }}</span>
                </div>
              </div>
              <button class="icon-btn" @click="detail = null"><AppIcon name="x" /></button>
            </div>

            <div class="det-list">
              <div class="det-row"><span>Supplier</span><strong>{{ detail.sellerName || 'Unknown' }}</strong></div>
              <div class="det-row"><span>Supplier type</span><strong>{{ detail.sellerType || '—' }}</strong></div>
              <div class="det-row"><span>Rating</span><strong>{{ detail.rating || '—' }}</strong></div>
              <div class="det-row"><span>Shipping from</span><strong>{{ detail.shippingOrigin || 'China' }}</strong></div>
              <div class="det-row"><span>Unit price</span><strong>{{ fmtCny(detail.cnyPrice ?? 0) }} · {{ cnyToGhs(detail.cnyPrice ?? 0) }}</strong></div>
              <div class="det-row"><span>Minimum order</span><strong>{{ detail.moq ?? 1 }} units</strong></div>
              <div class="det-row">
                <span>Min. order cost</span>
                <strong>{{ fmtCny((detail.cnyPrice ?? 0) * (detail.moq ?? 1)) }} · {{ cnyToGhs((detail.cnyPrice ?? 0) * (detail.moq ?? 1)) }}</strong>
              </div>
              <div class="det-row"><span>Landed cost / unit</span><strong>{{ cnyToGhs(landedUnit(detail.cnyPrice ?? 0)) }}</strong></div>
              <div class="det-row"><span>Margin @ 2.2× resale</span><strong style="color:var(--accent)">{{ marginPct(detail.cnyPrice ?? 0) }}%</strong></div>
            </div>

            <div v-if="detail.tags.length" class="src-tags" style="margin-top:14px">
              <span v-for="t in detail.tags" :key="t" class="src-tag">{{ t }}</span>
            </div>

            <div style="display:flex;gap:10px;margin-top:20px">
              <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="copyLink(detail)">
                <AppIcon name="copy" :size="14" /> Copy link
              </button>
              <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="contactSupplier(detail)">
                <AppIcon name="whatsapp" :size="14" /> Contact
              </button>
              <button class="btn btn-primary" style="flex:1;justify-content:center" @click="openListing(detail)">
                <AppIcon name="external" :size="14" /> Listing
              </button>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

    <!-- ══ Toast ═════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <Transition name="adm-toast">
        <div v-if="toast.visible" class="adm-toast" :class="{ err: toast.kind === 'err' }">
          <AppIcon :name="toast.kind === 'err' ? 'x' : 'check'" :size="15" />
          <span>{{ toast.text }}</span>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* ── Shared ───────────────────────────────────────────────────────────────── */

.spinner {
  width: 36px; height: 36px; border: 3px solid var(--border);
  border-top-color: var(--accent); border-radius: 50%;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg) } }

.seg-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 18px; height: 18px; margin-left: 6px; padding: 0 5px;
  border-radius: 20px; background: var(--accent); color: #fff;
  font-size: 11px; font-weight: 800;
}

.count-pill {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 26px; height: 22px; padding: 0 8px; border-radius: 20px;
  background: var(--surface-3); color: var(--ink-2);
  font-size: 12px; font-weight: 700;
}

/* ── Requests ─────────────────────────────────────────────────────────────── */

.req-toolbar {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap; margin-bottom: 16px;
}

.req-block {
  display: flex; align-items: center; gap: 12px; padding: 14px;
  border: 1px solid var(--border-3); border-radius: var(--r-lg);
  background: var(--surface-2);
}
.req-block .cell-mut { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.req-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 11px 2px; border-bottom: 1px solid var(--border-3);
  font-size: 13.5px; color: var(--muted);
}
.req-row strong { color: var(--ink); }

/* ── China catalogue ──────────────────────────────────────────────────────── */

.cat-search-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.src-note {
  display: flex; align-items: flex-start; gap: 10px; padding: 11px 15px;
  margin-bottom: 14px; border-radius: var(--r-lg); border: 1px solid #bfdbfe;
  background: #eff6ff; color: #1e40af; font-size: 12.5px; line-height: 1.5;
}
.src-note svg { flex: 0 0 18px; margin-top: 1px; }
.src-note code {
  background: rgba(30, 64, 175, .1); padding: 1px 5px; border-radius: 4px; font-size: 11.5px;
}
.src-note-err { border-color: #fecaca; background: #fef2f2; color: #b91c1c; }

.src-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: var(--gap);
}

.src-card {
  background: var(--surface); border: 1.5px solid var(--border); border-radius: var(--r-xl);
  overflow: hidden; display: flex; flex-direction: column;
  transition: box-shadow .18s, transform .18s;
}
.src-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
.src-card-1688   { border-top: 3px solid #e65a00; }
.src-card-taobao { border-top: 3px solid #ff4700; }

.src-thumb {
  position: relative; padding: 16px; background: var(--surface-2);
  border-bottom: 1px solid var(--border-3);
  display: flex; align-items: center; justify-content: center; min-height: 108px;
}
.src-thumb img {
  width: 72px; height: 72px; flex: 0 0 72px; border-radius: 14px; object-fit: cover;
  background: var(--surface); border: 1px solid var(--border-3);
}
.src-plat {
  display: inline-flex; align-items: center; font-size: 11px; font-weight: 800;
  padding: 3px 9px; border-radius: 6px; letter-spacing: .02em;
}
.src-thumb .src-plat { position: absolute; top: 10px; right: 10px; }
.plat-1688   { background: #fff3ed; color: #e65a00; border: 1px solid #fdc8a0; }
.plat-taobao { background: #fff0ed; color: #ff4700; border: 1px solid #fdb99a; }

.src-body { padding: 14px 16px; flex: 1; display: flex; flex-direction: column; gap: 8px; }

.src-name {
  font-size: 14px; font-weight: 700; color: var(--ink); line-height: 1.4;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.src-cn { font-size: 11.5px; color: var(--muted-2); line-height: 1.45; }

.src-sup { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--muted); font-weight: 500; }
.src-sup-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.src-verified {
  color: var(--accent); font-weight: 700; font-size: 11px;
  background: var(--green-50); padding: 1px 6px; border-radius: 5px; flex: 0 0 auto;
}

.src-meta { font-size: 11.5px; color: var(--muted-2); display: flex; flex-wrap: wrap; gap: 5px; }

.src-price-row {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 10px;
  margin-top: auto; padding-top: 8px;
}
.src-price { font-size: 19px; font-weight: 800; font-family: var(--font-head); color: var(--ink); letter-spacing: -.02em; }
.src-price-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
.src-margin {
  display: flex; flex-direction: column; align-items: flex-end;
  font-size: 14px; font-weight: 800; color: var(--accent); line-height: 1.1;
}
.src-margin span { font-size: 10.5px; font-weight: 600; color: var(--muted-2); margin-top: 2px; }

.src-actions { display: flex; gap: 8px; margin-top: 6px; }
.src-actions .btn { flex: 1; justify-content: center; }

.src-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.src-tag {
  background: var(--surface-2); border: 1px solid var(--border); color: var(--muted);
  font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px;
}

/* ── Detail modal ─────────────────────────────────────────────────────────── */

.det-img {
  width: 52px; height: 52px; flex: 0 0 52px; border-radius: 14px; object-fit: cover;
  background: var(--surface-2); border: 1px solid var(--border-3);
}
.det-list { display: flex; flex-direction: column; }
.det-row {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  padding: 10px 0; border-bottom: 1px solid var(--border-3);
  font-size: 13.5px; color: var(--muted);
}
.det-row:last-child { border-bottom: none; }
.det-row strong { color: var(--ink); text-align: right; }

/* ── Toast ────────────────────────────────────────────────────────────────── */

.adm-toast {
  position: fixed; left: 50%; bottom: 30px; z-index: 120;
  transform: translateX(-50%);
  display: flex; align-items: center; gap: 9px;
  padding: 12px 18px; border-radius: 12px;
  background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d;
  box-shadow: var(--shadow-lg); font-size: 13.5px; font-weight: 600; max-width: 92vw;
}
.adm-toast.err { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
.adm-toast svg { flex: 0 0 15px; }

.adm-toast-enter-active { transition: opacity .22s, transform .22s; }
.adm-toast-leave-active { transition: opacity .18s, transform .18s; }
.adm-toast-enter-from { opacity: 0; transform: translateX(-50%) translateY(12px); }
.adm-toast-leave-to   { opacity: 0; transform: translateX(-50%) translateY(8px); }

@media (max-width: 900px) {
  .src-grid { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
  .req-toolbar { flex-direction: column; align-items: stretch; }
}
</style>

