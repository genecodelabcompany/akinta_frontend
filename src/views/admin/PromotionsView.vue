<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminService, type Promotion } from '@/services/admin'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const loading = ref(true)
const error   = ref('')

const promotions = ref<Promotion[]>([])

const showCreate = ref(false)
const newPromo = ref({ code: '', name: '', type: 'percentage', value: 10, minOrderAmt: null as number | null, maxUses: null as number | null, validFrom: '', validUntil: '', isActive: true })
const creating = ref(false)

const showEdit = ref(false)
const editingPromo = ref<Promotion | null>(null)
const editForm = ref({ code: '', name: '', type: 'percentage', value: 10, minOrderAmt: null as number | null, maxUses: null as number | null, validFrom: '', validUntil: '', isActive: true })
const saving = ref(false)

const confirmDelete = ref<Promotion | null>(null)
const deleting = ref(false)

const stats = computed(() => {
  const total = promotions.value.length
  const active = promotions.value.filter(p => p.isActive).length
  const totalUses = promotions.value.reduce((s, p) => s + p.usedCount, 0)
  const expired = promotions.value.filter(p => p.validUntil && new Date(p.validUntil) < new Date()).length
  return { total, active, totalUses, expired }
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    promotions.value = await adminService.getPromotions()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load promotions'
  } finally {
    loading.value = false
  }
}

async function toggle(p: Promotion) {
  try {
    await adminService.togglePromotion(p.id, !p.isActive)
    p.isActive = !p.isActive
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to toggle promotion')
  }
}

function openEdit(p: Promotion) {
  editingPromo.value = p
  editForm.value = {
    code: p.code,
    name: p.name,
    type: p.type,
    value: p.value,
    minOrderAmt: p.minOrderAmt,
    maxUses: p.maxUses,
    validFrom: p.validFrom ? p.validFrom.slice(0, 10) : '',
    validUntil: p.validUntil ? p.validUntil.slice(0, 10) : '',
    isActive: p.isActive,
  }
  showEdit.value = true
}

async function saveEdit() {
  if (!editingPromo.value || saving.value) return
  saving.value = true
  try {
    const payload: any = { ...editForm.value }
    if (!payload.validFrom) delete payload.validFrom
    if (!payload.validUntil) payload.validUntil = null
    await adminService.updatePromotion(editingPromo.value.id, payload)
    showEdit.value = false
    editingPromo.value = null
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to update promotion')
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  if (!confirmDelete.value || deleting.value) return
  deleting.value = true
  try {
    await adminService.deletePromotion(confirmDelete.value.id)
    confirmDelete.value = null
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to delete promotion')
  } finally {
    deleting.value = false
  }
}

async function create() {
  if (!newPromo.value.code.trim() || creating.value) return
  creating.value = true
  try {
    const payload: any = { ...newPromo.value }
    if (!payload.validFrom) delete payload.validFrom
    if (!payload.validUntil) payload.validUntil = null
    await adminService.createPromotion(payload)
    showCreate.value = false
    newPromo.value = { code: '', name: '', type: 'percentage', value: 10, minOrderAmt: null, maxUses: null, validFrom: '', validUntil: '', isActive: true }
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to create promotion')
  } finally {
    creating.value = false
  }
}

function fmtDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isExpired(p: Promotion) {
  return p.validUntil && new Date(p.validUntil) < new Date()
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading promotions…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load promotions</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <!-- Stats row -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:22px">
        <div class="card card-pad" style="display:flex;flex-direction:column;gap:4px">
          <span class="muted" style="font-size:12px;font-weight:600">Total</span>
          <span style="font-size:24px;font-weight:800">{{ stats.total }}</span>
        </div>
        <div class="card card-pad" style="display:flex;flex-direction:column;gap:4px">
          <span class="muted" style="font-size:12px;font-weight:600">Active</span>
          <span style="font-size:24px;font-weight:800;color:var(--green)">{{ stats.active }}</span>
        </div>
        <div class="card card-pad" style="display:flex;flex-direction:column;gap:4px">
          <span class="muted" style="font-size:12px;font-weight:600">Total uses</span>
          <span style="font-size:24px;font-weight:800">{{ stats.totalUses }}</span>
        </div>
        <div class="card card-pad" style="display:flex;flex-direction:column;gap:4px">
          <span class="muted" style="font-size:12px;font-weight:600">Expired</span>
          <span style="font-size:24px;font-weight:800;color:var(--orange)">{{ stats.expired }}</span>
        </div>
      </div>

      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ promotions.filter(p => p.isActive).length }} active promotions</p>
        <button class="btn btn-primary" @click="showCreate = true"><AppIcon name="plus" :size="16" /> New promotion</button>
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Code</th><th>Name</th><th>Type</th><th>Value</th><th>Uses</th><th>Valid</th><th>Status</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in promotions" :key="p.id" :class="{ 'row-expired': isExpired(p) }">
              <td class="cell-strong" style="font-family:monospace">{{ p.code }}</td>
              <td>{{ p.name }}</td>
              <td>{{ p.type }}</td>
              <td>{{ p.type === 'percentage' ? `${p.value}%` : `$${p.value}` }}</td>
              <td>{{ p.usedCount }}{{ p.maxUses ? ` / ${p.maxUses}` : '' }}</td>
              <td style="font-size:12px;white-space:nowrap">
                <span>{{ fmtDate(p.validFrom) }}</span>
                <span v-if="p.validUntil" style="color:var(--muted)"> → {{ fmtDate(p.validUntil) }}</span>
              </td>
              <td><AppBadge :status="p.isActive ? 'active' : 'inactive'" /></td>
              <td class="right" style="white-space:nowrap">
                <button class="btn btn-sm btn-ghost" @click="openEdit(p)" title="Edit"><AppIcon name="edit" :size="14" /></button>
                <button class="btn btn-sm" :class="p.isActive ? 'btn-ghost' : 'btn-primary'" @click="toggle(p)" style="margin-left:6px">
                  {{ p.isActive ? 'Deactivate' : 'Activate' }}
                </button>
                <button class="btn btn-sm btn-ghost" style="margin-left:6px;color:#dc2626" @click="confirmDelete = p" title="Delete"><AppIcon name="trash" :size="14" /></button>
              </td>
            </tr>
            <tr v-if="promotions.length === 0">
              <td colspan="8" style="text-align:center;padding:40px;color:var(--muted)">No promotions yet. Create your first one!</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Create modal -->
      <Teleport to="body">
        <template v-if="showCreate">
          <div class="modal-scrim" @click="showCreate = false" />
          <div class="modal-wrap">
            <div class="modal-card" style="max-width:480px;width:100%">
              <div class="between" style="margin-bottom:20px">
                <h3 style="margin:0;font-size:17px;font-weight:800">Create promotion</h3>
                <button class="icon-btn" @click="showCreate = false"><AppIcon name="x" /></button>
              </div>
              <div style="display:flex;flex-direction:column;gap:14px">
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Code *</label>
                    <input v-model="newPromo.code" class="form-input" placeholder="e.g. SUMMER20" style="text-transform:uppercase" />
                  </div>
                  <div>
                    <label class="form-label">Name</label>
                    <input v-model="newPromo.name" class="form-input" placeholder="e.g. Summer Sale 20%" />
                  </div>
                </div>
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Type</label>
                    <select v-model="newPromo.type" class="form-input">
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed amount</option>
                    </select>
                  </div>
                  <div>
                    <label class="form-label">Value</label>
                    <input v-model.number="newPromo.value" type="number" class="form-input" />
                  </div>
                </div>
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Min. order amount</label>
                    <input v-model.number="newPromo.minOrderAmt" type="number" class="form-input" placeholder="Optional" />
                  </div>
                  <div>
                    <label class="form-label">Max uses</label>
                    <input v-model.number="newPromo.maxUses" type="number" class="form-input" placeholder="Unlimited" />
                  </div>
                </div>
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Valid from</label>
                    <input v-model="newPromo.validFrom" type="date" class="form-input" />
                  </div>
                  <div>
                    <label class="form-label">Valid until</label>
                    <input v-model="newPromo.validUntil" type="date" class="form-input" />
                  </div>
                </div>
              </div>
              <div class="between" style="margin-top:20px;gap:10px">
                <button class="btn btn-ghost" @click="showCreate = false">Cancel</button>
                <button class="btn btn-primary" :disabled="!newPromo.code.trim() || creating" @click="create">
                  {{ creating ? 'Creating…' : 'Create' }}
                </button>
              </div>
            </div>
          </div>
        </template>
      </Teleport>

      <!-- Edit modal -->
      <Teleport to="body">
        <template v-if="showEdit && editingPromo">
          <div class="modal-scrim" @click="showEdit = false" />
          <div class="modal-wrap">
            <div class="modal-card" style="max-width:480px;width:100%">
              <div class="between" style="margin-bottom:20px">
                <h3 style="margin:0;font-size:17px;font-weight:800">Edit promotion</h3>
                <button class="icon-btn" @click="showEdit = false"><AppIcon name="x" /></button>
              </div>
              <div style="display:flex;flex-direction:column;gap:14px">
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Code</label>
                    <input v-model="editForm.code" class="form-input" style="text-transform:uppercase" />
                  </div>
                  <div>
                    <label class="form-label">Name</label>
                    <input v-model="editForm.name" class="form-input" />
                  </div>
                </div>
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Type</label>
                    <select v-model="editForm.type" class="form-input">
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed amount</option>
                    </select>
                  </div>
                  <div>
                    <label class="form-label">Value</label>
                    <input v-model.number="editForm.value" type="number" class="form-input" />
                  </div>
                </div>
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Min. order amount</label>
                    <input v-model.number="editForm.minOrderAmt" type="number" class="form-input" placeholder="Optional" />
                  </div>
                  <div>
                    <label class="form-label">Max uses</label>
                    <input v-model.number="editForm.maxUses" type="number" class="form-input" placeholder="Unlimited" />
                  </div>
                </div>
                <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
                  <div>
                    <label class="form-label">Valid from</label>
                    <input v-model="editForm.validFrom" type="date" class="form-input" />
                  </div>
                  <div>
                    <label class="form-label">Valid until</label>
                    <input v-model="editForm.validUntil" type="date" class="form-input" />
                  </div>
                </div>
              </div>
              <div class="between" style="margin-top:20px;gap:10px">
                <button class="btn btn-ghost" @click="showEdit = false">Cancel</button>
                <button class="btn btn-primary" :disabled="!editForm.code.trim() || saving" @click="saveEdit">
                  {{ saving ? 'Saving…' : 'Save changes' }}
                </button>
              </div>
            </div>
          </div>
        </template>
      </Teleport>

      <!-- Delete confirmation -->
      <Teleport to="body">
        <template v-if="confirmDelete">
          <div class="modal-scrim" @click="confirmDelete = null" />
          <div class="modal-wrap">
            <div class="modal-card" style="max-width:380px;width:100%">
              <div class="between" style="margin-bottom:16px">
                <h3 style="margin:0;font-size:17px;font-weight:800">Delete promotion</h3>
                <button class="icon-btn" @click="confirmDelete = null"><AppIcon name="x" /></button>
              </div>
              <p style="margin:0 0 20px;color:var(--muted);line-height:1.5">
                Are you sure you want to delete <strong>{{ confirmDelete.code }}</strong>?
                This action cannot be undone.
              </p>
              <div class="between" style="gap:10px">
                <button class="btn btn-ghost" @click="confirmDelete = null">Cancel</button>
                <button class="btn" style="background:#dc2626;color:#fff" :disabled="deleting" @click="doDelete">
                  {{ deleting ? 'Deleting…' : 'Delete' }}
                </button>
              </div>
            </div>
          </div>
        </template>
      </Teleport>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
.row-expired { opacity: 0.5; }
</style>
