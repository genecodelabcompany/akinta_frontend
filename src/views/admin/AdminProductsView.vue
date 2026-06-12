<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const search = ref('')
const tab = ref('All')
const tabs = ['All', 'Active', 'Draft', 'Out of stock', 'Archived']
const raw = ref<any[]>([])
const loading = ref(false)

const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }
const STATUS_LABEL: Record<string, string> = { ACTIVE: 'Active', DRAFT: 'Draft', OUT_OF_STOCK: 'Out of stock', ARCHIVED: 'Archived', INACTIVE: 'Inactive' }

const products = computed(() =>
  raw.value.map((p) => ({
    name: p.name,
    store: p.store?.name || '—',
    category: p.category?.name || 'Uncategorized',
    price: Number(p.basePrice),
    status: p.status,
    statusLabel: STATUS_LABEL[p.status] || p.status,
    sold: p.totalSold || 0,
    created: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—',
    tint: tintFor(p.id),
  })),
)

const list = computed(() => {
  let r = products.value
  if (tab.value !== 'All') r = r.filter((p) => p.statusLabel === tab.value)
  if (search.value) {
    const q = search.value.toLowerCase()
    r = r.filter((p) => p.name.toLowerCase().includes(q) || p.store.toLowerCase().includes(q))
  }
  return r
})

const activeCount = computed(() => products.value.filter((p) => p.status === 'ACTIVE').length)
const totalSold = computed(() => products.value.reduce((s, p) => s + p.sold, 0))
const catalogValue = computed(() => products.value.reduce((s, p) => s + p.price, 0))

async function load() {
  loading.value = true
  try { raw.value = (await adminService.products()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Full marketplace catalog</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="layers" tint="violet" label="Total products" :value="String(products.length)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Active" :value="String(activeCount)" delta="" :up="true" />
      <StatCard icon="bag" tint="blue" label="Units sold" :value="String(totalSold)" delta="" :up="true" />
      <StatCard icon="dollar" tint="gold" label="Catalog value" :value="fmt(catalogValue, { decimals: 0 })" delta="" :up="true" />
    </div>

    <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
      <div class="seg"><button v-for="t in tabs" :key="t" :class="tab === t ? 'on' : ''" @click="tab = t">{{ t }}</button></div>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search products or stores…" /></div>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppTile icon="layers" tint="slate" :size="44" style="margin:0 auto 14px" />
      <h3 style="margin:0 0 6px">No products found</h3>
      <p class="cell-mut" style="margin:0">Products listed by sellers will appear here.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Product</th><th>Store</th><th>Category</th><th>Status</th><th>Sold</th><th>Listed</th><th class="right">Price</th></tr>
        </thead>
        <tbody>
          <tr v-for="(p, i) in list" :key="i">
            <td>
              <div class="prod-cell">
                <AppTile icon="pkg" :tint="p.tint" :size="36" />
                <div class="cell-strong">{{ p.name }}</div>
              </div>
            </td>
            <td>{{ p.store }}</td>
            <td class="muted">{{ p.category }}</td>
            <td><AppBadge :status="p.statusLabel" /></td>
            <td>{{ p.sold }}</td>
            <td class="muted">{{ p.created }}</td>
            <td class="right cell-strong">{{ fmt(p.price) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
