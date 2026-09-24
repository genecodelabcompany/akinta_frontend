<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { addressService, type Address, type AddressPayload } from '@/services/addresses'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

// ─── State ────────────────────────────────────────────────────────────────────
const addresses  = ref<Address[]>([])
const loading    = ref(true)
const saving     = ref(false)
const deletingId = ref<string | null>(null)
const showForm   = ref(false)
const editTarget = ref<Address | null>(null)
const errorMsg   = ref('')

const COUNTRIES = ['Ghana', 'Nigeria', 'Kenya', 'South Africa', 'Uganda', 'Rwanda', 'Tanzania', 'Other']

const BLANK: AddressPayload = {
  label: '',
  firstName: '',
  lastName: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  country: 'GH',
  postalCode: '',
  phone: '',
  isDefault: false,
}

const form = reactive<AddressPayload>({ ...BLANK })

function openAdd() {
  Object.assign(form, BLANK)
  editTarget.value = null
  showForm.value = true
  errorMsg.value = ''
}

function openEdit(addr: Address) {
  Object.assign(form, {
    label:      addr.label      ?? '',
    firstName:  addr.firstName,
    lastName:   addr.lastName,
    line1:      addr.line1,
    line2:      addr.line2      ?? '',
    city:       addr.city,
    state:      addr.state      ?? '',
    country:    addr.country,
    postalCode: addr.postalCode ?? '',
    phone:      addr.phone      ?? '',
    isDefault:  addr.isDefault,
  })
  editTarget.value = addr
  showForm.value = true
  errorMsg.value = ''
}

function closeForm() {
  showForm.value = false
  editTarget.value = null
}

// ─── API calls ────────────────────────────────────────────────────────────────
onMounted(async () => {
  try {
    addresses.value = await addressService.list()
  } finally {
    loading.value = false
  }
})

async function save() {
  if (!form.firstName || !form.lastName || !form.line1 || !form.city) {
    errorMsg.value = 'Please fill in all required fields.'
    return
  }
  saving.value = true
  errorMsg.value = ''
  try {
    const payload = { ...form } as AddressPayload
    if (editTarget.value) {
      const updated = await addressService.update(editTarget.value.id, payload)
      const idx = addresses.value.findIndex(a => a.id === updated.id)
      if (idx !== -1) addresses.value[idx] = updated
      if (updated.isDefault) markDefault(updated.id)
    } else {
      const created = await addressService.create(payload)
      if (created.isDefault) markDefault(created.id)
      addresses.value.unshift(created)
    }
    closeForm()
  } catch (e: any) {
    errorMsg.value = e?.response?.data?.message ?? 'Failed to save address.'
  } finally {
    saving.value = false
  }
}

async function makeDefault(id: string) {
  try {
    await addressService.setDefault(id)
    markDefault(id)
  } catch {}
}

function markDefault(id: string) {
  addresses.value.forEach(a => { a.isDefault = a.id === id })
}

async function remove(id: string) {
  deletingId.value = id
  try {
    await addressService.remove(id)
    addresses.value = addresses.value.filter(a => a.id !== id)
    // Promote next if default was removed
    if (addresses.value.length && !addresses.value.some(a => a.isDefault)) {
      addresses.value[0].isDefault = true
    }
  } finally {
    deletingId.value = null
  }
}

function fullAddr(a: Address) {
  return [a.line1, a.line2, a.city, a.state, a.country].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="between" style="margin-bottom:24px">
      <div>
        <h2 style="font-size:22px;font-weight:800;margin:0 0 4px;letter-spacing:-.02em">Saved Addresses</h2>
        <p style="color:var(--muted);font-size:13.5px;margin:0">Manage your delivery locations</p>
      </div>
      <button class="btn btn-primary" @click="openAdd">
        <AppIcon name="plus" :size="16" /> Add address
      </button>
    </div>

    <!-- Loading skeletons -->
    <div v-if="loading" class="addr-grid">
      <div v-for="i in 3" :key="i" class="addr-skeleton" />
    </div>

    <!-- Empty state -->
    <div v-else-if="addresses.length === 0 && !showForm" class="card card-pad" style="display:grid;place-items:center;padding:72px;text-align:center">
      <AppTile icon="map" tint="blue" :size="64" :radius="18" />
      <h3 style="margin-top:18px;font-size:18px;font-weight:700">No addresses yet</h3>
      <p class="muted" style="max-width:340px;margin:8px 0 24px;line-height:1.6;font-size:13.5px">
        Add a delivery address so you can check out faster on your next order.
      </p>
      <button class="btn btn-primary" @click="openAdd">
        <AppIcon name="plus" :size="15" /> Add your first address
      </button>
    </div>

    <!-- Address grid -->
    <div v-else-if="!showForm" class="addr-grid">
      <div
        v-for="addr in addresses"
        :key="addr.id"
        class="addr-card"
        :class="{ default: addr.isDefault }"
      >
        <!-- Badge -->
        <div v-if="addr.isDefault" class="addr-default-badge">
          <AppIcon name="check" :size="11" /> Default
        </div>

        <!-- Label chip -->
        <div v-if="addr.label" class="addr-label-chip">{{ addr.label }}</div>

        <!-- Name -->
        <div class="addr-name">{{ addr.firstName }} {{ addr.lastName }}</div>

        <!-- Address lines -->
        <div class="addr-lines">
          <div>{{ addr.line1 }}</div>
          <div v-if="addr.line2">{{ addr.line2 }}</div>
          <div>{{ addr.city }}<template v-if="addr.state">, {{ addr.state }}</template></div>
          <div>{{ addr.country }}<template v-if="addr.postalCode"> · {{ addr.postalCode }}</template></div>
        </div>

        <!-- Phone -->
        <div v-if="addr.phone" class="addr-phone">
          <AppIcon name="whatsapp" :size="13" style="color:var(--accent)" />
          {{ addr.phone }}
        </div>

        <!-- Actions -->
        <div class="addr-actions">
          <button
            v-if="!addr.isDefault"
            class="btn btn-ghost btn-sm"
            @click="makeDefault(addr.id)"
          >Set default</button>
          <button class="btn btn-ghost btn-sm" @click="openEdit(addr)">
            <AppIcon name="edit" :size="13" /> Edit
          </button>
          <button
            class="btn btn-ghost btn-sm addr-del"
            :disabled="deletingId === addr.id"
            @click="remove(addr.id)"
          >
            <AppIcon name="trash" :size="13" />
            {{ deletingId === addr.id ? '…' : 'Delete' }}
          </button>
        </div>
      </div>

      <!-- Add new card -->
      <button class="addr-add-card" @click="openAdd">
        <AppIcon name="plus" :size="24" style="color:var(--accent);margin-bottom:8px" />
        <span>Add new address</span>
      </button>
    </div>

    <!-- ─── Add / Edit Form ─────────────────────────────────────────────────── -->
    <div v-if="showForm" class="card card-pad">
      <div class="between" style="margin-bottom:24px">
        <h3 style="font-size:17px;font-weight:700;margin:0">
          {{ editTarget ? 'Edit address' : 'New address' }}
        </h3>
        <button class="icon-btn" @click="closeForm"><AppIcon name="x" /></button>
      </div>

      <div class="addr-form-grid">
        <!-- Label -->
        <div class="addr-field" style="grid-column:1/-1">
          <label>Label <span class="opt">(optional)</span></label>
          <input v-model="form.label" placeholder="e.g. Home, Office, Mum's place" />
        </div>

        <!-- Name -->
        <div class="addr-field">
          <label>First name <span class="req">*</span></label>
          <input v-model="form.firstName" placeholder="Kwame" />
        </div>
        <div class="addr-field">
          <label>Last name <span class="req">*</span></label>
          <input v-model="form.lastName" placeholder="Mensah" />
        </div>

        <!-- Street -->
        <div class="addr-field" style="grid-column:1/-1">
          <label>Street address <span class="req">*</span></label>
          <input v-model="form.line1" placeholder="15 Ring Road, Osu" />
        </div>
        <div class="addr-field" style="grid-column:1/-1">
          <label>Apartment / Suite <span class="opt">(optional)</span></label>
          <input v-model="form.line2" placeholder="Flat 3B" />
        </div>

        <!-- City / State -->
        <div class="addr-field">
          <label>City <span class="req">*</span></label>
          <input v-model="form.city" placeholder="Accra" />
        </div>
        <div class="addr-field">
          <label>State / Region <span class="opt">(optional)</span></label>
          <input v-model="form.state" placeholder="Greater Accra" />
        </div>

        <!-- Country / Postal -->
        <div class="addr-field">
          <label>Country</label>
          <select v-model="form.country">
            <option value="GH">Ghana</option>
            <option value="NG">Nigeria</option>
            <option value="KE">Kenya</option>
            <option value="ZA">South Africa</option>
            <option value="UG">Uganda</option>
            <option value="RW">Rwanda</option>
            <option value="TZ">Tanzania</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div class="addr-field">
          <label>Postal code <span class="opt">(optional)</span></label>
          <input v-model="form.postalCode" placeholder="GA-182-8887" />
        </div>

        <!-- Phone -->
        <div class="addr-field" style="grid-column:1/-1">
          <label>Phone number <span class="opt">(optional)</span></label>
          <input v-model="form.phone" placeholder="+233 24 000 0000" type="tel" />
        </div>

        <!-- Default toggle -->
        <div class="addr-field addr-default-toggle" style="grid-column:1/-1">
          <label class="toggle-row">
            <input v-model="form.isDefault" type="checkbox" class="addr-checkbox" />
            <span class="toggle-label">Set as default delivery address</span>
          </label>
        </div>
      </div>

      <!-- Error -->
      <div v-if="errorMsg" class="addr-error">
        <AppIcon name="x" :size="13" /> {{ errorMsg }}
      </div>

      <!-- Buttons -->
      <div class="center gap12" style="margin-top:24px;justify-content:flex-end">
        <button class="btn btn-ghost" @click="closeForm">Cancel</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          <span v-if="saving" class="addr-spin" />
          <AppIcon v-else name="check" :size="15" />
          {{ saving ? 'Saving…' : (editTarget ? 'Save changes' : 'Add address') }}
        </button>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* ── Grid ─────────────────────────────────────────────────────────────────── */
.addr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

/* ── Cards ────────────────────────────────────────────────────────────────── */
.addr-card {
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: var(--r-xl);
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 0;
  position: relative;
  transition: box-shadow var(--t-base), border-color var(--t-base);
}

.addr-card:hover { box-shadow: var(--shadow-md); }
.addr-card.default { border-color: var(--accent); background: var(--green-50); }

.addr-default-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: var(--accent);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 20px;
  margin-bottom: 12px;
  align-self: flex-start;
}

.addr-label-chip {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .08em;
  color: var(--accent);
  margin-bottom: 6px;
}

.addr-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
  margin-bottom: 10px;
}

.addr-lines {
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.7;
  margin-bottom: 10px;
}

.addr-phone {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 18px;
}

.addr-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid var(--border-3);
}

.addr-del { color: var(--danger) !important; }
.addr-del:hover { background: #fef2f2 !important; }

/* Add card */
.addr-add-card {
  border: 2px dashed var(--border);
  border-radius: var(--r-xl);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 40px 20px;
  background: none;
  cursor: pointer;
  color: var(--muted);
  font-size: 13.5px;
  font-weight: 600;
  transition: all var(--t-fast);
  min-height: 160px;
}

.addr-add-card:hover {
  border-color: var(--accent);
  background: var(--green-50);
  color: var(--accent);
}

/* Skeleton */
.addr-skeleton {
  height: 220px;
  border-radius: var(--r-xl);
  background: linear-gradient(90deg, var(--surface-2) 25%, var(--surface-3) 50%, var(--surface-2) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}

@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

/* ── Form ─────────────────────────────────────────────────────────────────── */
.addr-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.addr-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.addr-field label {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-2);
}

.addr-field input,
.addr-field select {
  height: 42px;
  border: 1.5px solid var(--border);
  border-radius: 10px;
  padding: 0 14px;
  font-size: 14px;
  color: var(--ink);
  background: var(--bg);
  font-family: inherit;
  outline: none;
  transition: border-color var(--t-fast), box-shadow var(--t-fast);
}

.addr-field input:focus,
.addr-field select:focus {
  border-color: var(--accent);
  box-shadow: var(--shadow-focus);
}

.addr-field input::placeholder { color: var(--muted-2); }

.req { color: var(--danger); }
.opt { color: var(--muted-2); font-weight: 400; font-size: 12px; }

.addr-default-toggle { margin-top: 4px; }

.toggle-row {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.addr-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
  cursor: pointer;
  flex: 0 0 18px;
}

.toggle-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--ink);
}

.addr-error {
  display: flex;
  align-items: center;
  gap: 7px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 13px;
  padding: 10px 14px;
  border-radius: 10px;
  margin-top: 16px;
}

.addr-spin {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,.35); border-top-color: #fff;
  animation: spin .6s linear infinite; flex: 0 0 14px;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 640px) {
  .addr-form-grid { grid-template-columns: 1fr; }
  .addr-field { grid-column: 1 / -1 !important; }
}
</style>
