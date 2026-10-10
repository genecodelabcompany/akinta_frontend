<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'

// Section permissions a staff admin can be granted (must match backend ADMIN_SECTIONS).
const SECTIONS = [
  'sellers', 'customers', 'riders', 'orders', 'transactions', 'escrow', 'products',
  'sourcing', 'logistics', 'disputes', 'analytics', 'marketing', 'subscriptions',
  'settings', 'support', 'audit', 'api', 'staff',
]

const raw = ref<any[]>([])
const loading = ref(false)

function parsePerms(p: any): string[] {
  if (Array.isArray(p)) return p
  try { const v = JSON.parse(p); return Array.isArray(v) ? v : [] } catch { return [] }
}

const staff = computed(() =>
  raw.value.map((a) => ({
    userId: a.user?.id,
    name: `${a.user?.firstName ?? ''} ${a.user?.lastName ?? ''}`.trim() || a.user?.email,
    email: a.user?.email,
    superAdmin: a.user?.activeRole === 'SUPER_ADMIN',
    perms: parsePerms(a.permissions),
  })),
)

async function load() {
  loading.value = true
  try { raw.value = (await adminService.staff()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)

/* ── Create staff ──────────────────────────────────────────── */
const showCreate = ref(false)
const creating = ref(false)
const result = ref<{ email: string; tempPassword?: string } | null>(null)
const form = reactive<{ firstName: string; lastName: string; email: string; permissions: string[] }>({ firstName: '', lastName: '', email: '', permissions: [] })

function openCreate() {
  Object.assign(form, { firstName: '', lastName: '', email: '', permissions: [] })
  result.value = null
  showCreate.value = true
}
function toggle(arr: string[], s: string) {
  const i = arr.indexOf(s)
  if (i === -1) arr.push(s); else arr.splice(i, 1)
}

async function submit() {
  if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) return toast.error('Name and email are required')
  if (!form.permissions.length) return toast.error('Select at least one section')
  creating.value = true
  try {
    const res = await adminService.createStaff({ ...form, email: form.email.trim() })
    result.value = { email: form.email.trim(), tempPassword: res?.tempPassword }
    toast.success('Staff admin created')
    await load()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { creating.value = false }
}

/* ── Edit permissions ──────────────────────────────────────── */
const editingUser = ref<string | null>(null)
const editPerms = ref<string[]>([])
const savingPerms = ref(false)

function startEdit(s: any) { editingUser.value = s.userId; editPerms.value = [...s.perms] }
async function savePerms(userId: string) {
  savingPerms.value = true
  try {
    await adminService.updateStaffPermissions(userId, editPerms.value)
    toast.success('Permissions updated')
    editingUser.value = null
    await load()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { savingPerms.value = false }
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Staff admins & section permissions</p>
      <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Add staff</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <StatCard icon="users" tint="blue" label="Total admins" :value="String(staff.length)" delta="" :up="true" />
      <StatCard icon="shield" tint="violet" label="Super admins" :value="String(staff.filter(s => s.superAdmin).length)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Scoped staff" :value="String(staff.filter(s => !s.superAdmin).length)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Admin</th><th>Access</th><th class="right">Action</th></tr></thead>
        <tbody>
          <tr v-for="s in staff" :key="s.userId">
            <td><div class="cell-strong">{{ s.name }}</div><div class="cell-mut">{{ s.email }}</div></td>
            <td style="max-width:520px">
              <template v-if="editingUser === s.userId">
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  <button v-for="sec in SECTIONS" :key="sec" class="perm-chip" :class="{ on: editPerms.includes(sec) }" @click="toggle(editPerms, sec)">{{ sec }}</button>
                </div>
              </template>
              <template v-else>
                <span v-if="s.superAdmin" class="badge no-dot" style="background:#f5f3ff;color:#6d28d9">Full access (Super Admin)</span>
                <span v-else-if="s.perms.includes('*')" class="badge no-dot" style="background:#f5f3ff;color:#6d28d9">All sections</span>
                <div v-else style="display:flex;flex-wrap:wrap;gap:5px">
                  <span v-for="p in s.perms" :key="p" class="badge no-dot" style="background:var(--surface-3);color:var(--ink-2)">{{ p }}</span>
                  <span v-if="!s.perms.length" class="cell-mut">No sections</span>
                </div>
              </template>
            </td>
            <td class="right">
              <template v-if="s.superAdmin"><span class="cell-mut" style="font-size:12.5px">—</span></template>
              <template v-else-if="editingUser === s.userId">
                <button class="btn btn-primary btn-sm" :disabled="savingPerms" @click="savePerms(s.userId)">Save</button>
                <button class="btn btn-ghost btn-sm" @click="editingUser = null">Cancel</button>
              </template>
              <button v-else class="btn btn-ghost btn-sm" @click="startEdit(s)"><AppIcon name="edit" :size="14" /> Permissions</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create staff modal -->
    <Teleport to="body">
    <div v-if="showCreate" class="tm-overlay" @click.self="showCreate = false">
      <div class="tm-modal">
        <template v-if="!result">
          <h3 style="margin:0 0 4px">Add staff admin</h3>
          <p class="muted" style="margin:0 0 16px;font-size:13px">Create a scoped admin with access to only the chosen sections.</p>
          <div style="display:flex;gap:12px">
            <div class="tm-fg" style="flex:1"><label>First name</label><input v-model="form.firstName" class="form-input" /></div>
            <div class="tm-fg" style="flex:1"><label>Last name</label><input v-model="form.lastName" class="form-input" /></div>
          </div>
          <div class="tm-fg"><label>Email</label><input v-model="form.email" type="email" class="form-input" placeholder="staff@example.com" /></div>
          <div class="tm-fg">
            <label>Section access</label>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
              <button v-for="sec in SECTIONS" :key="sec" class="perm-chip" :class="{ on: form.permissions.includes(sec) }" @click="toggle(form.permissions, sec)">{{ sec }}</button>
            </div>
          </div>
          <div class="center" style="gap:10px;justify-content:flex-end;margin-top:10px">
            <button class="btn btn-ghost" @click="showCreate = false">Cancel</button>
            <button class="btn btn-primary" :disabled="creating" @click="submit">{{ creating ? 'Creating…' : 'Create staff' }}</button>
          </div>
        </template>
        <template v-else>
          <h3 style="margin:0 0 10px">✅ Staff admin created</h3>
          <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;font-size:14px">
            <div><strong>Email:</strong> {{ result.email }}</div>
            <div v-if="result.tempPassword" style="margin-top:6px"><strong>Temp password:</strong> <code>{{ result.tempPassword }}</code></div>
          </div>
          <div class="center" style="gap:10px;justify-content:flex-end;margin-top:16px">
            <button class="btn btn-primary" @click="showCreate = false">Done</button>
          </div>
        </template>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.tm-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.tm-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 520px; box-shadow: 0 20px 60px rgba(0,0,0,.25); max-height: 90vh; overflow: auto; }
.tm-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.tm-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
.perm-chip { padding: 5px 11px; border-radius: 20px; border: 1px solid var(--border); background: var(--surface); font-size: 12px; font-weight: 600; color: var(--muted); cursor: pointer; text-transform: capitalize; }
.perm-chip.on { background: var(--accent); color: #fff; border-color: var(--accent); }
</style>
