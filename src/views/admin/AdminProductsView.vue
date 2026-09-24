<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type AdminProduct } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import api from '@/services/api'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const productList = ref<AdminProduct[]>([])

const filterStatus = ref<'all' | 'active' | 'pending' | 'flagged' | 'removed'>('all')
const filterCat    = ref('All')
const search       = ref('')

const cats = computed(() => ['All', ...Array.from(new Set(productList.value.map(p => p.category?.name || 'Uncategorized')))])

const filtered = computed(() => {
  let r = filterStatus.value === 'all'
    ? productList.value
    : productList.value.filter(p => p.status === filterStatus.value)
  if (filterCat.value !== 'All') r = r.filter(p => (p.category?.name || 'Uncategorized') === filterCat.value)
  if (search.value) r = r.filter(p =>
    p.name.toLowerCase().includes(search.value.toLowerCase()) ||
    (p.store?.name || '').toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})

const stats = computed(() => ({
  total:   productList.value.length,
  active:  productList.value.filter(p => p.status === 'active').length,
  pending: productList.value.filter(p => p.status === 'pending' || p.status === 'draft').length,
  flagged: productList.value.filter(p => p.status === 'flagged').length,
}))

async function approve(p: AdminProduct) {
  try {
    await api.patch(`/admin/products/${p.id}/approve`)
    p.status = 'active'
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to approve product')
  }
}

async function remove(p: AdminProduct) {
  try {
    await api.patch(`/admin/products/${p.id}/remove`)
    p.status = 'removed'
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to remove product')
  }
}

async function restore(p: AdminProduct) {
  try {
    await api.patch(`/admin/products/${p.id}/restore`)
    p.status = 'active'
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to restore product')
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    productList.value = await adminService.getProducts()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load products'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const ABADGE: Record<string, string> = {
  active: 'active', pending: 'Pending', draft: 'Pending', flagged: 'Cancelled', removed: 'low'
}
const ALABEL: Record<string, string> = {
  active: 'Active', pending: 'Pending review', draft: 'Pending review', flagged: 'Flagged', removed: 'Removed'
}
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading products…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load products</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <PageHead title="Products Catalog" sub="Review, approve, and moderate seller listings">
        <div class="center" style="gap:10px">
          <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
        </div>
      </PageHead>

      <!-- KPIs -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="layers" tint="blue"   label="Total products"   :value="String(stats.total)"   delta="across all sellers" :up="true" />
        <StatCard icon="check"  tint="green"  label="Active listings"  :value="String(stats.active)"  delta="live on platform"   :up="true" />
        <StatCard icon="clock"  tint="gold"   label="Pending review"   :value="String(stats.pending)" delta="need approval"      :up="false" />
        <StatCard icon="eye"    tint="rose"   label="Flagged"          :value="String(stats.flagged)" delta="under review"       :up="false" />
      </div>

      <!-- Filters -->
      <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
        <div class="center" style="gap:8px;flex-wrap:wrap">
          <button v-for="f in ['all','active','pending','flagged','removed']" :key="f"
            :class="['btn btn-sm', filterStatus === f ? 'btn-dark' : 'btn-ghost']"
            @click="filterStatus = f as any"
          >
            {{ f.charAt(0).toUpperCase() + f.slice(1) }}
            <span v-if="f==='pending' && stats.pending > 0"
              style="background:#f59e0b;color:#fff;border-radius:6px;padding:0 5px;font-size:10.5px;font-weight:700;margin-left:2px">{{ stats.pending }}</span>
            <span v-if="f==='flagged' && stats.flagged > 0"
              style="background:#dc2626;color:#fff;border-radius:6px;padding:0 5px;font-size:10.5px;font-weight:700;margin-left:2px">{{ stats.flagged }}</span>
          </button>
        </div>
        <div class="center" style="gap:10px">
          <select class="form-input" style="height:38px;padding:0 10px;min-width:140px" v-model="filterCat">
            <option v-for="c in cats" :key="c">{{ c }}</option>
          </select>
          <div class="search" style="min-width:220px">
            <AppIcon name="search" :size="17" />
            <input v-model="search" placeholder="Search product or seller…" />
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr>
              <th>Product</th><th>Seller</th><th>Category</th>
              <th>Price</th><th>Stock</th><th>Listing status</th><th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filtered" :key="p.id">
              <td>
                <div class="prod-cell">
                  <AppTile icon="box" tint="blue" :size="36" />
                  <div>
                    <div class="cell-strong">{{ p.name }}</div>
                    <div class="cell-mut">{{ p.id }}</div>
                  </div>
                </div>
              </td>
              <td class="muted">{{ p.store?.name || '—' }}</td>
              <td>{{ p.category?.name || '—' }}</td>
              <td class="cell-strong">{{ fmt(p.price) }}</td>
              <td>{{ p.stock }}</td>
              <td>
                <div>
                  <AppBadge :status="ABADGE[p.status] || 'pending'" :text="ALABEL[p.status] || p.status" />
                </div>
              </td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button v-if="p.status === 'pending' || p.status === 'draft' || p.status === 'flagged'" class="btn btn-primary btn-sm" @click="approve(p)">
                    <AppIcon name="check" :size="13" /> Approve
                  </button>
                  <button v-if="p.status === 'removed'" class="btn btn-ghost btn-sm" @click="restore(p)">Restore</button>
                  <button v-if="p.status !== 'removed'" class="icon-btn" style="width:32px;height:32px;color:#dc2626" title="Remove listing" @click="remove(p)">
                    <AppIcon name="trash" :size="14" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="filtered.length === 0">
              <td colspan="7" style="text-align:center;padding:40px;color:var(--muted)">No products match this filter.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
