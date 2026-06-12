<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { addressesService, type Address } from '@/services/addresses'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const list = ref<Address[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)

const showForm = ref(false)
const saving = ref(false)
const editingId = ref<string | null>(null)
const blank = { label: '', firstName: '', lastName: '', line1: '', line2: '', city: '', state: '', country: 'GH', postalCode: '', phone: '', isDefault: false }
const form = reactive({ ...blank })

async function load() {
  loading.value = true
  try { list.value = await addressesService.mine() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)

function openAdd() { Object.assign(form, blank); editingId.value = null; showForm.value = true }
function openEdit(a: Address) { Object.assign(form, { ...blank, ...a }); editingId.value = a.id; showForm.value = true }

async function save() {
  if (!form.firstName.trim() || !form.lastName.trim() || !form.line1.trim() || !form.city.trim()) {
    return toast.error('Name, address line and city are required')
  }
  saving.value = true
  try {
    if (editingId.value) await addressesService.update(editingId.value, { ...form })
    else await addressesService.create({ ...form })
    toast.success(editingId.value ? 'Address updated' : 'Address added')
    showForm.value = false
    await load()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { saving.value = false }
}

async function makeDefault(id: string) {
  busy.value = id
  try { await addressesService.setDefault(id); await load() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { busy.value = null }
}

async function remove(id: string) {
  if (!confirm('Delete this address?')) return
  busy.value = id
  try { await addressesService.remove(id); toast.success('Address deleted'); await load() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { busy.value = null }
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <div>
        <h2 style="margin:0;font-size:22px;font-weight:800">Saved Addresses</h2>
        <p class="muted" style="margin:2px 0 0;font-size:13px">Manage your delivery addresses</p>
      </div>
      <button class="btn btn-primary" @click="openAdd"><AppIcon name="plus" :size="16" /> Add address</button>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>

    <div v-else-if="!list.length" class="card card-pad" style="display:grid;place-items:center;padding:64px;text-align:center">
      <AppTile icon="map" tint="green" :size="60" :radius="18" />
      <h3 style="margin-top:18px;font-size:19px">No saved addresses</h3>
      <p class="muted" style="max-width:340px;margin-top:8px;line-height:1.6">Add a delivery address to check out faster next time.</p>
      <button class="btn btn-primary" style="margin-top:20px" @click="openAdd"><AppIcon name="plus" :size="16" /> Add your first address</button>
    </div>

    <div v-else class="grid" style="grid-template-columns:repeat(2,1fr);gap:16px">
      <div v-for="a in list" :key="a.id" class="card card-pad" style="position:relative">
        <div class="between" style="margin-bottom:10px">
          <div class="center" style="gap:8px">
            <AppTile icon="map" tint="green" :size="36" />
            <div>
              <div class="cell-strong">{{ a.label || 'Address' }}</div>
              <div class="cell-mut">{{ a.firstName }} {{ a.lastName }}</div>
            </div>
          </div>
          <span v-if="a.isDefault" class="badge no-dot" style="background:#dcfce7;color:#15803d">Default</span>
        </div>
        <div class="muted" style="font-size:13.5px;line-height:1.6">
          {{ a.line1 }}<template v-if="a.line2">, {{ a.line2 }}</template><br />
          {{ a.city }}<template v-if="a.state">, {{ a.state }}</template> {{ a.postalCode }}<br />
          {{ a.country }}<template v-if="a.phone"> · {{ a.phone }}</template>
        </div>
        <div class="center" style="gap:8px;margin-top:14px;border-top:1px solid var(--border-2);padding-top:12px">
          <button v-if="!a.isDefault" class="btn btn-ghost btn-sm" :disabled="busy === a.id" @click="makeDefault(a.id)">Set default</button>
          <button class="btn btn-ghost btn-sm" @click="openEdit(a)"><AppIcon name="edit" :size="14" /> Edit</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger,#dc2626);margin-left:auto" :disabled="busy === a.id" @click="remove(a.id)"><AppIcon name="trash" :size="14" /> Delete</button>
        </div>
      </div>
    </div>

    <!-- Add/Edit modal -->
    <Teleport to="body">
    <div v-if="showForm" class="ad-overlay" @click.self="showForm = false">
      <div class="ad-modal">
        <div class="ad-head"><h3 style="margin:0">{{ editingId ? 'Edit address' : 'Add address' }}</h3></div>

        <div class="ad-body">
          <div class="ad-fg"><label>Label (optional)</label><input v-model="form.label" class="form-input" placeholder="Home, Office…" /></div>
          <div style="display:flex;gap:12px">
            <div class="ad-fg" style="flex:1"><label>First name</label><input v-model="form.firstName" class="form-input" /></div>
            <div class="ad-fg" style="flex:1"><label>Last name</label><input v-model="form.lastName" class="form-input" /></div>
          </div>
          <div class="ad-fg"><label>Address line 1</label><input v-model="form.line1" class="form-input" placeholder="Street, house no." /></div>
          <div class="ad-fg"><label>Address line 2 (optional)</label><input v-model="form.line2" class="form-input" placeholder="Apartment, landmark" /></div>
          <div style="display:flex;gap:12px">
            <div class="ad-fg" style="flex:1"><label>City</label><input v-model="form.city" class="form-input" /></div>
            <div class="ad-fg" style="flex:1"><label>State / Region</label><input v-model="form.state" class="form-input" /></div>
          </div>
          <div style="display:flex;gap:12px">
            <div class="ad-fg" style="flex:1"><label>Country</label><input v-model="form.country" class="form-input" /></div>
            <div class="ad-fg" style="flex:1"><label>Postal code</label><input v-model="form.postalCode" class="form-input" /></div>
          </div>
          <div class="ad-fg"><label>Phone</label><input v-model="form.phone" class="form-input" placeholder="+233…" /></div>
          <label class="center" style="gap:8px;font-size:13.5px;cursor:pointer">
            <input type="checkbox" v-model="form.isDefault" /> Set as default delivery address
          </label>
        </div>

        <div class="ad-foot">
          <button class="btn btn-ghost" @click="showForm = false">Cancel</button>
          <button class="btn btn-primary" :disabled="saving" @click="save">{{ saving ? 'Saving…' : 'Save address' }}</button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.ad-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.ad-modal { background: #fff; border-radius: 16px; width: 100%; max-width: 520px; max-height: 90vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.ad-head { padding: 20px 24px; border-bottom: 1px solid var(--border-2); flex: 0 0 auto; }
.ad-body { padding: 20px 24px; overflow-y: auto; flex: 1 1 auto; }
.ad-foot { padding: 14px 24px; border-top: 1px solid var(--border-2); display: flex; gap: 10px; justify-content: flex-end; flex: 0 0 auto; }
.ad-fg { margin-bottom: 13px; display: flex; flex-direction: column; gap: 6px; }
.ad-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
</style>
