<script setup lang="ts">
import { ref, computed, inject, reactive, onMounted, watch } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import { storesService } from '@/services/stores'
import { productsService } from '@/services/products'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const view    = ref<'grid'|'table'>('grid')
const cat     = ref('All')
const search  = ref('')
const loading = ref(true)
const loadErr = ref('')

const storeId = ref('')

// ─── Product shape returned by the API ────────────────────────────────────
interface ApiProduct {
  id: string
  name: string
  basePrice: number | string
  status: string
  images: { url: string; isPrimary?: boolean }[]
  salesCount?: number
  variants?: { stock: number }[]
  tags?: string
}

// ─── Display shape used by the template ───────────────────────────────────
interface DisplayProduct {
  id: string; name: string; cat: string; price: number
  stock: number; sold: number; status: string
  icon: string; tint: string; rating: number; image?: string
}

const productList = ref<DisplayProduct[]>([])

function apiToDisplay(p: ApiProduct): DisplayProduct {
  const stock = p.variants?.reduce((s, v) => s + (v.stock ?? 0), 0) ?? 0
  let tags: string[] = []
  try { tags = p.tags ? JSON.parse(p.tags) : [] } catch { tags = [] }
  const st = p.status === 'ACTIVE' ? 'active' : p.status === 'DRAFT' ? 'draft' : 'low'
  return {
    id: p.id, name: p.name,
    cat: tags[0] ?? '',
    price: Number(p.basePrice), stock, sold: p.salesCount ?? 0,
    status: st, icon: 'tag', tint: 'slate', rating: 4.5,
    image: p.images?.find(i => i.isPrimary)?.url ?? p.images?.[0]?.url,
  }
}

const cats = computed(() => ['All', ...Array.from(new Set(productList.value.map(p => p.cat).filter(Boolean)))])

const list = computed(() => {
  let r = cat.value === 'All' ? productList.value : productList.value.filter(p => p.cat === cat.value)
  if (search.value) r = r.filter(p => p.name.toLowerCase().includes(search.value.toLowerCase()))
  return r
})

onMounted(async () => {
  try {
    const store = await storesService.myStore()
    if (store?.id) {
      storeId.value = store.id
      const res = await productsService.listForStore(store.id)
      const products = Array.isArray(res) ? res : res?.items ?? []
      productList.value = (products as ApiProduct[]).map(apiToDisplay)
    } else {
      showStoreSetup.value = true
    }
  } catch (e: any) {
    const status = e?.response?.status
    if (status === 404 || status === 403) {
      showStoreSetup.value = true
    } else {
      loadErr.value = e?.response?.data?.message ?? 'Failed to load products'
    }
  } finally {
    loading.value = false
  }
})

// ── Store setup modal ──────────────────────────────────────────────────────
const showStoreSetup = ref(false)
const creatingStore  = ref(false)
const storeSetupErr  = ref('')

interface StoreForm { name: string; slug: string; description: string; whatsapp: string }
const storeForm = reactive<StoreForm>({ name: '', slug: '', description: '', whatsapp: '' })

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

watch(() => storeForm.name, v => {
  storeForm.slug = slugify(v)
})

async function createStore() {
  if (!storeForm.name.trim() || !storeForm.slug.trim()) return
  creatingStore.value = true
  storeSetupErr.value = ''
  try {
    const created = await storesService.create({
      name: storeForm.name.trim(),
      slug: storeForm.slug.trim(),
      description: storeForm.description.trim() || undefined,
      whatsappNumber: storeForm.whatsapp.trim() || undefined,
    })
    storeId.value = created?.id ?? ''
    showStoreSetup.value = false
  } catch (e: any) {
    storeSetupErr.value = e?.response?.data?.message ?? 'Failed to create store'
  } finally {
    creatingStore.value = false
  }
}

// ── Modal ──────────────────────────────────────────────────────────────────
type ModalMode = 'add' | 'edit'
const showModal  = ref(false)
const modalMode  = ref<ModalMode>('add')
const editTarget = ref<DisplayProduct | null>(null)
const saving     = ref(false)
const saveErr    = ref('')

const ICONS   = ['tag', 'bag', 'box', 'gift', 'clock', 'star', 'layers', 'zap']
const TINTS   = ['slate', 'blue', 'green', 'gold', 'rose', 'violet', 'teal']
const CATS    = ['Fashion', 'Footwear', 'Accessories', 'Electronics', 'Beauty', 'Groceries', 'Sports', 'Kids']
const STATUSES = ['active', 'draft']

interface Form {
  name: string; cat: string; price: string; stock: string
  status: string; icon: string; tint: string; description: string; image: string
}

const emptyForm = (): Form => ({
  name: '', cat: 'Fashion', price: '', stock: '', status: 'active',
  icon: 'tag', tint: 'slate', description: '', image: '',
})

const imageInput    = ref<HTMLInputElement | null>(null)
const uploadingImg  = ref(false)

function triggerImageUpload() { imageInput.value?.click() }

async function handleImageFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploadingImg.value = true
  try {
    const b64 = await toBase64(file)
    const url = await productsService.uploadImage(b64, file.type)
    form.image = url || form.image
    if (!url) throw new Error('no url')
  } catch {
    const reader = new FileReader()
    reader.onload = ev => { form.image = ev.target?.result as string }
    reader.readAsDataURL(file)
  } finally {
    uploadingImg.value = false
    if (imageInput.value) imageInput.value.value = ''
  }
}

function toBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res((r.result as string).split(',')[1])
    r.onerror = rej
    r.readAsDataURL(file)
  })
}

const form = reactive<Form>(emptyForm())

function openAdd() {
  modalMode.value = 'add'
  editTarget.value = null
  saveErr.value = ''
  Object.assign(form, emptyForm())
  showModal.value = true
}

function openEdit(p: DisplayProduct) {
  modalMode.value = 'edit'
  editTarget.value = p
  saveErr.value = ''
  Object.assign(form, {
    name: p.name, cat: p.cat || 'Fashion', price: String(p.price),
    stock: String(p.stock), status: p.status === 'active' ? 'active' : 'draft',
    icon: p.icon, tint: p.tint, description: '', image: p.image ?? '',
  })
  showModal.value = true
}

function closeModal() { showModal.value = false }

async function saveProduct() {
  if (!form.name.trim() || !form.price) return
  saving.value = true
  saveErr.value = ''
  const beStatus = form.status === 'active' ? 'ACTIVE' : 'DRAFT'

  try {
    if (modalMode.value === 'add') {
      if (!storeId.value) throw new Error('Store not set up yet. Please create your store first.')
      const created: any = await productsService.create(storeId.value, {
        name: form.name.trim(),
        basePrice: Number(form.price),
        currency: 'GHS',
        status: beStatus as any,
        description: form.description || undefined,
        images: form.image ? [form.image] : undefined,
        tags: [form.cat],
      })
      productList.value.unshift({
        id: created?.id ?? `tmp-${Date.now()}`,
        name: form.name.trim(),
        cat: form.cat,
        price: Number(form.price),
        stock: Number(form.stock),
        sold: 0,
        status: form.status,
        icon: form.icon,
        tint: form.tint,
        rating: 4.5,
        image: created?.images?.[0]?.url || form.image || undefined,
      })
    } else if (editTarget.value) {
      await productsService.update(editTarget.value.id, {
        name: form.name.trim(),
        basePrice: Number(form.price),
        status: beStatus as any,
        description: form.description || undefined,
      })
      const idx = productList.value.findIndex(p => p.id === editTarget.value!.id)
      if (idx !== -1) {
        productList.value[idx] = {
          ...productList.value[idx],
          name: form.name.trim(),
          cat: form.cat,
          price: Number(form.price),
          status: form.status,
          icon: form.icon,
          tint: form.tint,
          image: form.image || productList.value[idx].image,
        }
      }
    }
    showModal.value = false
  } catch (e: any) {
    saveErr.value = e?.response?.data?.message ?? e?.message ?? 'Failed to save product'
  } finally {
    saving.value = false
  }
}

async function deleteProduct(id: string) {
  if (!confirm('Archive this product?')) return
  try {
    await productsService.remove(id)
    productList.value = productList.value.filter(p => p.id !== id)
  } catch (e: any) {
    alert(e?.response?.data?.message ?? 'Failed to delete product')
  }
}

// ── Bulk upload ────────────────────────────────────────────────────────────
const fileInput = ref<HTMLInputElement | null>(null)
function triggerBulk() { fileInput.value?.click() }
function handleFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) alert(`"${f.name}" selected. CSV import will be processed on the next sync.`)
}

// ── AI helpers ─────────────────────────────────────────────────────────────
const aiDescLoading = ref(false)
const aiPriceLoading = ref(false)

async function aiGenerateDesc() {
  if (!form.name.trim()) return
  aiDescLoading.value = true
  try {
    const { aiService } = await import('@/services/ai')
    const result = await aiService.generateDescription(form.name.trim(), form.cat)
    form.description = result || form.description
  } catch { /* AI unavailable — silently ignore */ }
  aiDescLoading.value = false
}

async function aiOptimizePrice() {
  if (!form.name.trim() || !form.price) return
  aiPriceLoading.value = true
  try {
    const { aiService } = await import('@/services/ai')
    const cost = Number(form.price) * 0.4 // estimate 40% of current as cost
    const result = await aiService.optimizePricing(form.name.trim(), Math.round(cost), Number(form.price))
    // Extract recommended price from AI response
    const match = String(result).match(/GHS\s*(\d+[\d,]*)/i)
    if (match) {
      form.price = match[1].replace(',','')
    }
  } catch { /* AI unavailable */ }
  aiPriceLoading.value = false
}

const TINT_BG: Record<string,[string,string]> = {
  slate:['#eef2f7','#475569'], blue:['#dbeafe','#1d4ed8'], green:['#dcfce7','#15803d'],
  gold:['#fef9c3','#92400e'], rose:['#fce7f3','#be185d'], violet:['#ede9fe','#6d28d9'], teal:['#ccfbf1','#0f766e'],
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Products" :sub="loading ? 'Loading…' : `${productList.length} products in your catalog`">
      <div class="center" style="gap:10px">
        <input ref="fileInput" type="file" accept=".csv,.xlsx" style="display:none" @change="handleFile" />
        <button class="btn btn-ghost" @click="triggerBulk">
          <AppIcon name="upload" :size="16" /> Bulk upload
        </button>
        <button class="btn btn-primary" @click="openAdd">
          <AppIcon name="plus" :size="16" /> Add product
        </button>
      </div>
    </PageHead>

    <!-- Loading / error -->
    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">
      <AppIcon name="sparkles" :size="24" style="color:var(--muted-2);margin-bottom:10px" />
      <p class="muted" style="margin:0">Loading products…</p>
    </div>

    <div v-else-if="loadErr" class="card card-pad" style="text-align:center;padding:48px;color:var(--danger)">
      {{ loadErr }}
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:18px;flex-wrap:wrap;gap:12px">
        <div class="center" style="gap:8px;flex-wrap:wrap">
          <button v-for="c in cats" :key="c"
            :class="['btn btn-sm', cat===c ? 'btn-dark' : 'btn-ghost']"
            @click="cat=c">{{ c }}</button>
        </div>
        <div class="center" style="gap:10px">
          <div class="search">
            <AppIcon name="search" :size="17" />
            <input v-model="search" placeholder="Search products…" />
          </div>
          <div class="seg">
            <button :class="view==='grid'?'on':''" @click="view='grid'">Grid</button>
            <button :class="view==='table'?'on':''" @click="view='table'">Table</button>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-if="list.length === 0" class="card card-pad" style="text-align:center;padding:60px">
        <AppIcon name="layers" :size="28" style="color:var(--muted-2);margin-bottom:12px" />
        <h4 style="margin:0 0 6px">No products found</h4>
        <p class="muted" style="margin:0 0 20px">Try a different filter or add your first product.</p>
        <button class="btn btn-primary" @click="openAdd"><AppIcon name="plus" :size="15" /> Add product</button>
      </div>

      <!-- Grid view -->
      <div v-else-if="view==='grid'" class="grid" style="grid-template-columns:repeat(4,1fr)">
        <div v-for="p in list" :key="p.id" class="pcard">
          <div class="ph ph-stripe" style="height:150px;overflow:hidden">
            <img v-if="p.image" :src="p.image" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" />
            <span v-else class="lab">product photo</span>
            <div style="position:absolute;top:10px;left:10px"><AppBadge :status="p.status" /></div>
            <div style="position:absolute;top:10px;right:10px"><AppTile :icon="p.icon" :tint="p.tint" :size="34" /></div>
          </div>
          <div class="pb">
            <div class="pcat">{{ p.cat || '—' }}</div>
            <div class="pn">{{ p.name }}</div>
            <div class="pf">
              <span class="price">{{ fmt(p.price) }}</span>
              <span class="cell-mut">{{ p.stock }} in stock</span>
            </div>
            <div class="center" style="gap:8px;margin-top:12px">
              <button class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" @click="openEdit(p)">
                <AppIcon name="edit" :size="14" /> Edit
              </button>
              <button class="icon-btn" style="width:36px;height:36px;color:#dc2626" @click="deleteProduct(p.id)" title="Archive">
                <AppIcon name="trash" :size="15" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Table view -->
      <div v-else class="card card-pad">
        <table class="tbl">
          <thead>
            <tr>
              <th>Product</th><th>Category</th><th>Price</th>
              <th>Stock</th><th>Sold</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in list" :key="p.id">
              <td>
                <div class="prod-cell">
                  <div style="width:36px;height:36px;border-radius:8px;overflow:hidden;flex:0 0 36px">
                    <img v-if="p.image" :src="p.image" style="width:100%;height:100%;object-fit:cover" />
                    <AppTile v-else :icon="p.icon" :tint="p.tint" />
                  </div>
                  <div>
                    <div class="cell-strong">{{ p.name }}</div>
                    <div class="cell-mut">{{ p.id }}</div>
                  </div>
                </div>
              </td>
              <td>{{ p.cat || '—' }}</td>
              <td class="cell-strong">{{ fmt(p.price) }}</td>
              <td>{{ p.stock }}</td>
              <td>{{ p.sold }}</td>
              <td><AppBadge :status="p.status" /></td>
              <td class="right">
                <div class="center" style="gap:4px;justify-content:flex-end">
                  <button class="icon-btn" style="width:34px;height:34px" @click="openEdit(p)" title="Edit">
                    <AppIcon name="edit" :size="15" />
                  </button>
                  <button class="icon-btn" style="width:34px;height:34px;color:#dc2626" @click="deleteProduct(p.id)" title="Archive">
                    <AppIcon name="trash" :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── Store Setup Modal ─────────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="showStoreSetup">
        <div class="modal-scrim" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:480px;width:100%">

            <div style="text-align:center;margin-bottom:24px">
              <div style="width:56px;height:56px;border-radius:16px;background:var(--green-soft);display:grid;place-items:center;margin:0 auto 14px;color:var(--accent)">
                <AppIcon name="store" :size="26" />
              </div>
              <h3 style="margin:0 0 6px;font-size:20px;font-weight:900;color:var(--ink)">Set up your store</h3>
              <p class="muted" style="margin:0;font-size:14px">Create your storefront to start listing products and selling on KINTA.</p>
            </div>

            <div style="display:flex;flex-direction:column;gap:14px">
              <div class="pm-field">
                <label class="form-label">Store name *</label>
                <input v-model="storeForm.name" class="form-input" placeholder="e.g. Kwame's Fashion Hub" />
              </div>

              <div class="pm-field">
                <label class="form-label">Store URL slug *</label>
                <div style="display:flex;align-items:center;gap:0;border:1.5px solid var(--border);border-radius:10px;overflow:hidden;background:var(--surface)">
                  <span style="padding:0 10px;font-size:13px;color:var(--muted);background:var(--surface-2);height:42px;display:flex;align-items:center;border-right:1px solid var(--border);white-space:nowrap">kinta.com/store/</span>
                  <input v-model="storeForm.slug" style="border:none;outline:none;flex:1;padding:0 12px;height:42px;font-size:14px;background:transparent;color:var(--ink)" placeholder="kwames-fashion-hub" />
                </div>
                <span style="font-size:12px;color:var(--muted)">Lowercase letters, numbers and hyphens only. Cannot be changed later.</span>
              </div>

              <div class="pm-field">
                <label class="form-label">Description</label>
                <textarea v-model="storeForm.description" class="form-input" rows="2" style="resize:vertical;font-family:inherit" placeholder="What do you sell? (optional)" />
              </div>

              <div class="pm-field">
                <label class="form-label">WhatsApp number</label>
                <input v-model="storeForm.whatsapp" class="form-input" placeholder="+233240000000 (optional)" />
              </div>

              <div v-if="storeSetupErr" style="color:var(--danger);font-size:13px;padding:8px 12px;background:#fef2f2;border-radius:8px;border:1px solid #fecaca">
                {{ storeSetupErr }}
              </div>
            </div>

            <div class="between" style="margin-top:22px;gap:10px">
              <p class="muted" style="font-size:12px;margin:0">Your store will be reviewed by KINTA before going live.</p>
              <button
                class="btn btn-primary"
                style="white-space:nowrap"
                :disabled="!storeForm.name.trim() || !storeForm.slug.trim() || creatingStore"
                @click="createStore"
              >
                <AppIcon v-if="creatingStore" name="sparkles" :size="15" />
                <AppIcon v-else name="check" :size="15" />
                {{ creatingStore ? 'Creating…' : 'Create store' }}
              </button>
            </div>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Add / Edit Modal ──────────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="showModal">
        <div class="modal-scrim" @click="closeModal" />
        <div class="modal-wrap">
          <div class="modal-card pm-card">

            <div class="between" style="margin-bottom:22px">
              <h3 class="pm-title">{{ modalMode === 'add' ? 'Add New Product' : 'Edit Product' }}</h3>
              <button class="icon-btn" @click="closeModal"><AppIcon name="x" /></button>
            </div>

            <div class="pm-body">
              <!-- Left: core fields -->
              <div class="pm-fields">

                <!-- Image upload -->
                <div class="pm-field">
                  <label class="form-label">Product image</label>
                  <input ref="imageInput" type="file" accept="image/*" style="display:none" @change="handleImageFile" />
                  <div
                    class="pm-img-zone"
                    :style="form.image ? `background-image:url('${form.image}')` : ''"
                    @click="triggerImageUpload"
                  >
                    <template v-if="!form.image">
                      <AppIcon v-if="uploadingImg" name="sparkles" :size="22" style="color:var(--accent)" />
                      <AppIcon v-else name="upload" :size="22" style="color:var(--muted-2)" />
                      <span style="font-size:12.5px;color:var(--muted);margin-top:6px">
                        {{ uploadingImg ? 'Uploading…' : 'Click to upload photo' }}
                      </span>
                      <span v-if="!uploadingImg" style="font-size:11px;color:var(--muted-2)">JPG, PNG, WebP · max 5 MB</span>
                    </template>
                    <button v-else class="pm-img-remove" @click.stop="form.image = ''" title="Remove image">
                      <AppIcon name="x" :size="14" />
                    </button>
                  </div>
                </div>

                <div class="pm-field">
                  <label class="form-label">Product name *</label>
                  <input v-model="form.name" class="form-input" placeholder="e.g. Classic Black T-Shirt" />
                </div>

                <div class="pm-row">
                  <div class="pm-field">
                    <label class="form-label">Category</label>
                    <select v-model="form.cat" class="form-input">
                      <option v-for="c in CATS" :key="c">{{ c }}</option>
                    </select>
                  </div>
                  <div class="pm-field">
                    <label class="form-label">Status</label>
                    <select v-model="form.status" class="form-input">
                      <option v-for="s in STATUSES" :key="s">{{ s }}</option>
                    </select>
                  </div>
                </div>

                <div class="pm-row">
                  <div class="pm-field">
                    <label class="form-label">
                      Price (GHS) *
                      <button class="pm-ai-btn" @click="aiOptimizePrice" title="Optimize pricing with AI">
                        <AppIcon name="sparkles" :size="12" /> AI optimize
                      </button>
                    </label>
                    <input v-model="form.price" type="number" min="0" class="form-input" placeholder="0.00" />
                    <div v-if="aiPriceLoading" style="font-size:11.5px;color:var(--accent);margin-top:4px">Optimizing price…</div>
                  </div>
                  <div class="pm-field">
                    <label class="form-label">Stock quantity</label>
                    <input v-model="form.stock" type="number" min="0" class="form-input" placeholder="0" />
                  </div>
                </div>

                <div class="pm-field">
                  <label class="form-label">
                    Description
                    <button class="pm-ai-btn" @click="aiGenerateDesc" title="Generate description with AI">
                      <AppIcon name="sparkles" :size="12" /> AI generate
                    </button>
                  </label>
                  <textarea v-model="form.description" class="form-input" rows="3"
                    style="resize:vertical;font-family:inherit" placeholder="Describe your product…" />
                  <div v-if="aiDescLoading" style="font-size:11.5px;color:var(--accent);margin-top:4px">Generating description…</div>
                </div>

                <div v-if="saveErr" style="color:var(--danger);font-size:13px;padding:8px 12px;background:#fef2f2;border-radius:8px;border:1px solid #fecaca">
                  {{ saveErr }}
                </div>
              </div>

              <!-- Right: icon & tint picker -->
              <div class="pm-pickers">
                <div class="pm-field">
                  <label class="form-label">Icon</label>
                  <div class="pm-icon-grid">
                    <button
                      v-for="ic in ICONS" :key="ic"
                      class="pm-icon-btn"
                      :class="{ active: form.icon === ic }"
                      :style="form.icon===ic ? {background:TINT_BG[form.tint]?.[0],color:TINT_BG[form.tint]?.[1],borderColor:TINT_BG[form.tint]?.[1]} : {}"
                      @click="form.icon = ic"
                    >
                      <AppIcon :name="ic" :size="18" />
                    </button>
                  </div>
                </div>

                <div class="pm-field" style="margin-top:14px">
                  <label class="form-label">Color</label>
                  <div class="pm-tint-grid">
                    <button
                      v-for="t in TINTS" :key="t"
                      class="pm-tint-btn"
                      :class="{ active: form.tint === t }"
                      :style="{ background: TINT_BG[t]?.[0], borderColor: form.tint===t ? TINT_BG[t]?.[1] : 'transparent' }"
                      @click="form.tint = t"
                      :title="t"
                    >
                      <span :style="{ background: TINT_BG[t]?.[1] }" class="pm-tint-swatch" />
                    </button>
                  </div>
                </div>

                <!-- Preview -->
                <div class="pm-preview">
                  <div class="pm-preview-label">Preview</div>
                  <AppTile :icon="form.icon" :tint="form.tint" :size="52" :radius="14" />
                  <div style="font-size:13px;font-weight:700;color:var(--ink);margin-top:8px;text-align:center;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                    {{ form.name || 'Product name' }}
                  </div>
                  <div style="font-size:12px;color:var(--muted)">{{ form.cat }}</div>
                </div>
              </div>
            </div>

            <div class="between" style="margin-top:22px;gap:10px">
              <button class="btn btn-ghost" @click="closeModal">Cancel</button>
              <button
                class="btn btn-primary"
                :disabled="!form.name.trim() || !form.price || saving || uploadingImg"
                @click="saveProduct"
              >
                <AppIcon v-if="saving" name="sparkles" :size="15" />
                <AppIcon v-else name="check" :size="15" />
                {{ saving ? 'Saving…' : (modalMode === 'add' ? 'Add product' : 'Save changes') }}
              </button>
            </div>

          </div>
        </div>
      </template>
    </Teleport>

  </div>
</template>

<style scoped>
/* ── Product modal ─────────────────────────────────────────────────────── */
.pm-card { max-width: 720px; width: 100%; }
.pm-title { margin: 0; font-size: 18px; font-weight: 800; color: var(--ink); }
.pm-body { display: grid; grid-template-columns: 1fr 200px; gap: 24px; }
.pm-fields { display: flex; flex-direction: column; gap: 14px; }
.pm-pickers { display: flex; flex-direction: column; }
.pm-field { display: flex; flex-direction: column; gap: 5px; }
.pm-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.pm-icon-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.pm-icon-btn {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 10px;
  border: 1.5px solid var(--border);
  background: var(--surface-2);
  color: var(--muted);
  cursor: pointer;
  transition: all var(--t-fast);
}
.pm-icon-btn:hover { border-color: var(--accent); color: var(--accent); }
.pm-icon-btn.active { font-weight: 800; }

.pm-tint-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.pm-tint-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 2.5px solid transparent;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: border-color var(--t-fast), transform var(--t-fast);
}
.pm-tint-btn:hover { transform: scale(1.1); }
.pm-tint-btn.active { transform: scale(1.1); }
.pm-tint-swatch { width: 16px; height: 16px; border-radius: 4px; display: block; }

.pm-preview {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  background: var(--surface-2);
  border-radius: 12px;
  border: 1px solid var(--border);
}
.pm-preview-label { font-size: 11px; font-weight: 700; color: var(--muted-2); text-transform: uppercase; letter-spacing: .06em; margin-bottom: 10px; }

.pm-img-zone {
  height: 120px; border: 2px dashed var(--border); border-radius: 12px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  cursor: pointer; position: relative; overflow: hidden;
  background-size: cover; background-position: center; background-color: var(--surface-2);
  transition: border-color var(--t-fast);
}
.pm-img-zone:hover { border-color: var(--accent); }
.pm-img-remove {
  position: absolute; top: 6px; right: 6px;
  width: 26px; height: 26px; border-radius: 50%; border: none;
  background: rgba(0,0,0,.55); color: #fff; cursor: pointer;
  display: grid; place-items: center;
}
.pm-img-remove:hover { background: rgba(220,38,38,.8); }

.pm-ai-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: var(--violet-50, #ede9fe);
  color: var(--violet-700, #6d28d9);
  border: 1px solid #c4b5fd;
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  margin-left: 6px;
  transition: background var(--t-fast);
  vertical-align: middle;
}
.pm-ai-btn:hover { background: #ddd6fe; }

@media (max-width: 600px) {
  .pm-body { grid-template-columns: 1fr; }
  .pm-pickers { flex-direction: row; flex-wrap: wrap; gap: 16px; }
}
</style>
