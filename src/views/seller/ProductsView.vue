<script setup lang="ts">
import { ref, reactive, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { useStore } from '@/composables/useStore'
import { productsService } from '@/services/products'
import { storesService } from '@/services/stores'
import { uploadsService } from '@/services/uploads'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const { store, loadStore, setStore } = useStore()

const view = ref<'grid' | 'table'>('grid')
const cat = ref('All')
const search = ref('')
const raw = ref<any[]>([])
const loading = ref(false)

const TINTS = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TINTS[h % TINTS.length]
}
function stockOf(p: any) {
  return (p.variants || []).reduce((s: number, v: any) => s + (v.stock || 0), 0)
}

const mapped = computed(() =>
  raw.value.map((p) => ({
    id: p.id,
    name: p.name,
    cat: p.category?.name || 'Uncategorized',
    price: Number(p.basePrice),
    stock: stockOf(p),
    sold: p.totalSold || 0,
    status: p.status,
    icon: 'pkg',
    tint: tintFor(p.id),
  })),
)

const cats = computed(() => ['All', ...Array.from(new Set(mapped.value.map((p) => p.cat)))])
const list = computed(() => {
  let r = cat.value === 'All' ? mapped.value : mapped.value.filter((p) => p.cat === cat.value)
  if (search.value) r = r.filter((p) => p.name.toLowerCase().includes(search.value.toLowerCase()))
  return r
})

async function loadProducts() {
  const s = await loadStore()
  if (!s) {
    raw.value = []
    return
  }
  loading.value = true
  try {
    const res = await productsService.listForStore(s.id)
    raw.value = Array.isArray(res) ? res : res?.items || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(loadProducts)

/* ── Product create / edit ─────────────────────────────── */
const showForm = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = reactive({ name: '', basePrice: 0, comparePrice: 0, status: 'ACTIVE', description: '' })
const images = ref<string[]>([])
const uploadingImage = ref(false)

async function onImagePick(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploadingImage.value = true
  try {
    const res = await uploadsService.image(file)
    images.value.push(res.url)
    toast.success('Image uploaded')
  } catch (err: any) {
    toast.error(apiErrorMessage(err, 'Image upload failed (Cloudinary not configured?)'))
  } finally {
    uploadingImage.value = false
    ;(e.target as HTMLInputElement).value = ''
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { name: '', basePrice: 0, comparePrice: 0, status: 'ACTIVE', description: '' })
  images.value = []
  showForm.value = true
}
function openEdit(id: string) {
  const full = raw.value.find((x) => x.id === id)
  if (!full) return
  editingId.value = id
  Object.assign(form, {
    name: full.name,
    basePrice: Number(full.basePrice),
    comparePrice: Number(full.comparePrice || 0),
    status: full.status,
    description: full.description || '',
  })
  showForm.value = true
}

async function save() {
  if (!store.value) return toast.error('Create your store first')
  if (!form.name.trim()) return toast.error('Product name is required')
  if (!form.basePrice || form.basePrice <= 0) return toast.error('Enter a valid price')
  saving.value = true
  try {
    const payload: any = {
      name: form.name.trim(),
      basePrice: Number(form.basePrice),
      status: form.status,
      description: form.description || undefined,
    }
    if (form.comparePrice) payload.comparePrice = Number(form.comparePrice)
    if (editingId.value) {
      await productsService.update(editingId.value, payload)
      toast.success('Product updated')
    } else {
      await productsService.create(store.value.id, { ...payload, currency: store.value.currency || 'GHS', images: images.value })
      toast.success('Product created')
    }
    showForm.value = false
    await loadProducts()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    saving.value = false
  }
}

async function remove(id: string, name: string) {
  if (!confirm(`Archive "${name}"? It will be hidden from your catalog.`)) return
  try {
    await productsService.remove(id)
    toast.success('Product archived')
    await loadProducts()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  }
}

/* ── Store bootstrap (first-time sellers) ──────────────── */
const showStoreForm = ref(false)
const creatingStore = ref(false)
const storeForm = reactive({ name: '', whatsappNumber: '' })
function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}
async function createStore() {
  if (!storeForm.name.trim()) return toast.error('Store name is required')
  creatingStore.value = true
  try {
    const slug = `${slugify(storeForm.name)}-${Date.now().toString(36).slice(-4)}`
    const s = await storesService.create({
      name: storeForm.name.trim(),
      slug,
      whatsappNumber: storeForm.whatsappNumber || undefined,
    })
    setStore(s)
    showStoreForm.value = false
    toast.success('Store created — add your first product!')
    await loadProducts()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    creatingStore.value = false
  }
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Products" :sub="store ? `${raw.length} products in your catalog` : 'Set up your store to start selling'">
      <div class="center" style="gap:10px">
        <button v-if="store" class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Add product</button>
      </div>
    </PageHead>

    <!-- No store yet -->
    <div v-if="!loading && !store" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppTile icon="store" tint="violet" :size="48" style="margin:0 auto 16px" />
      <h3 style="margin:0 0 6px">Create your store</h3>
      <p class="cell-mut" style="margin:0 0 18px">You need a store before you can add products.</p>
      <button class="btn btn-primary" @click="showStoreForm = true"><AppIcon name="plus" :size="16" /> Create store</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:18px;flex-wrap:wrap;gap:12px">
        <div class="center" style="gap:8px;flex-wrap:wrap">
          <button v-for="c in cats" :key="c" :class="['btn btn-sm', cat === c ? 'btn-dark' : 'btn-ghost']" @click="cat = c">{{ c }}</button>
        </div>
        <div class="center" style="gap:10px">
          <div class="search">
            <AppIcon name="search" :size="17" />
            <input v-model="search" placeholder="Search products…" />
          </div>
          <div class="seg">
            <button :class="view === 'grid' ? 'on' : ''" @click="view = 'grid'">Grid</button>
            <button :class="view === 'table' ? 'on' : ''" @click="view = 'table'">Table</button>
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading products…</div>

      <!-- Empty -->
      <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px 24px">
        <AppTile icon="pkg" tint="slate" :size="44" style="margin:0 auto 14px" />
        <h3 style="margin:0 0 6px">No products yet</h3>
        <p class="cell-mut" style="margin:0 0 18px">Add your first product to get your store live.</p>
        <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Add product</button>
      </div>

      <!-- Grid view -->
      <div v-else-if="view === 'grid'" class="grid" style="grid-template-columns:repeat(4,1fr)">
        <div v-for="p in list" :key="p.id" class="pcard">
          <div class="ph ph-stripe" style="height:150px">
            <span class="lab">product photo</span>
            <div style="position:absolute;top:10px;left:10px"><AppBadge :status="p.status" /></div>
            <div style="position:absolute;top:10px;right:10px"><AppTile :icon="p.icon" :tint="p.tint" :size="34" /></div>
          </div>
          <div class="pb">
            <div class="pcat">{{ p.cat }}</div>
            <div class="pn">{{ p.name }}</div>
            <div class="pf">
              <span class="price">{{ fmt(p.price) }}</span>
              <span class="cell-mut">{{ p.stock }} in stock</span>
            </div>
            <div class="center" style="gap:8px;margin-top:12px">
              <button class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" @click="openEdit(p.id)">
                <AppIcon name="edit" :size="14" /> Edit
              </button>
              <button class="icon-btn" style="width:36px;height:36px" title="Archive" @click="remove(p.id, p.name)">
                <AppIcon name="trash" :size="16" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Table view -->
      <div v-else class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="p in list" :key="p.id">
              <td>
                <div class="prod-cell">
                  <AppTile :icon="p.icon" :tint="p.tint" />
                  <div><div class="cell-strong">{{ p.name }}</div><div class="cell-mut">{{ p.id }}</div></div>
                </div>
              </td>
              <td>{{ p.cat }}</td>
              <td class="cell-strong">{{ fmt(p.price) }}</td>
              <td>{{ p.stock }}</td>
              <td>{{ p.sold }}</td>
              <td><AppBadge :status="p.status" /></td>
              <td class="right">
                <button class="icon-btn" style="width:34px;height:34px" @click="openEdit(p.id)"><AppIcon name="edit" :size="15" /></button>
                <button class="icon-btn" style="width:34px;height:34px" @click="remove(p.id, p.name)"><AppIcon name="trash" :size="15" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- Product form modal -->
    <div v-if="showForm" class="modal-overlay" @click.self="showForm = false">
      <div class="modal-box">
        <h3 style="margin:0 0 16px">{{ editingId ? 'Edit product' : 'Add product' }}</h3>
        <div class="form-group">
          <label>Name</label>
          <input v-model="form.name" class="form-input" placeholder="e.g. Nike Pegasus 39" />
        </div>
        <div style="display:flex;gap:12px">
          <div class="form-group" style="flex:1">
            <label>Price</label>
            <input v-model.number="form.basePrice" type="number" min="0" class="form-input" placeholder="0.00" />
          </div>
          <div class="form-group" style="flex:1">
            <label>Compare-at (optional)</label>
            <input v-model.number="form.comparePrice" type="number" min="0" class="form-input" placeholder="0.00" />
          </div>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select v-model="form.status" class="form-input">
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="INACTIVE">Inactive</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
          </select>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea v-model="form.description" class="form-input" rows="3" placeholder="Short product description"></textarea>
        </div>
        <div v-if="!editingId" class="form-group">
          <label>Images</label>
          <div class="center" style="gap:8px;flex-wrap:wrap">
            <img v-for="(u, i) in images" :key="i" :src="u" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:cover;border:1px solid var(--border)" />
            <label class="btn btn-ghost btn-sm" style="cursor:pointer">
              <AppIcon name="plus" :size="14" /> {{ uploadingImage ? 'Uploading…' : 'Add image' }}
              <input type="file" accept="image/*" hidden :disabled="uploadingImage" @change="onImagePick" />
            </label>
          </div>
        </div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-ghost" @click="showForm = false">Cancel</button>
          <button class="btn btn-primary" :disabled="saving" @click="save">{{ saving ? 'Saving…' : editingId ? 'Save changes' : 'Create product' }}</button>
        </div>
      </div>
    </div>

    <!-- Store create modal -->
    <div v-if="showStoreForm" class="modal-overlay" @click.self="showStoreForm = false">
      <div class="modal-box">
        <h3 style="margin:0 0 16px">Create your store</h3>
        <div class="form-group">
          <label>Store name</label>
          <input v-model="storeForm.name" class="form-input" placeholder="e.g. Ama's Fashion House" />
        </div>
        <div class="form-group">
          <label>WhatsApp number (optional)</label>
          <input v-model="storeForm.whatsappNumber" class="form-input" placeholder="+233…" />
        </div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-ghost" @click="showStoreForm = false">Cancel</button>
          <button class="btn btn-primary" :disabled="creatingStore" @click="createStore">{{ creatingStore ? 'Creating…' : 'Create store' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45);
  display: grid; place-items: center; z-index: 1000; padding: 20px;
}
.modal-box {
  background: #fff; border-radius: 16px; padding: 24px;
  width: 100%; max-width: 480px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
}
.form-group { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.form-group label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
textarea.form-input { resize: vertical; font-family: inherit; }
</style>
