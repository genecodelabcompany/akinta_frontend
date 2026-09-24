<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminService, type AdminStaff } from '@/services/admin'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import api from '@/services/api'

const loading = ref(true)
const error   = ref('')

const staff = ref<AdminStaff[]>([])

const showInvite = ref(false)
const inviteEmail = ref('')
const inviteFirstName = ref('')
const inviteLastName = ref('')
const inviteLevel = ref(1)
const inviting = ref(false)


const allPermissions = [
  'dashboard', 'sellers', 'orders', 'transactions', 'disputes',
  'customers', 'products', 'riders', 'logistics', 'sourcing',
  'promotions', 'subscriptions', 'settings', 'staff', 'audit',
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    staff.value = await adminService.getStaff()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load staff'
  } finally {
    loading.value = false
  }
}

async function sendInvite() {
  if (!inviteEmail.value.trim() || !inviteFirstName.value.trim() || !inviteLastName.value.trim() || inviting.value) return
  inviting.value = true
  try {
    await adminService.createStaff({
      email: inviteEmail.value,
      firstName: inviteFirstName.value,
      lastName: inviteLastName.value,
      adminLevel: inviteLevel.value,
    })
    showInvite.value = false
    inviteEmail.value = ''
    inviteFirstName.value = ''
    inviteLastName.value = ''
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to invite staff')
  } finally {
    inviting.value = false
  }
}


async function togglePermission(member: AdminStaff, perm: string) {
  const perms = member.permissions.includes(perm)
    ? member.permissions.filter(p => p !== perm)
    : [...member.permissions, perm]
  try {
    await adminService.updateStaffPermissions(member.userId, perms)
    member.permissions = perms
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to update permissions')
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading staff…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load staff</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">{{ staff.length }} admin team members</p>
        <button class="btn btn-primary" @click="showInvite = true"><AppIcon name="plus" :size="16" /> Add staff</button>
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Level</th><th>Permissions</th><th>Joined</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in staff" :key="s.id">
              <td>
                <div class="cell-strong">{{ s.user.firstName }} {{ s.user.lastName }}</div>
              </td>
              <td class="muted">{{ s.user.email }}</td>
              <td><AppBadge :status="s.adminLevel >= 3 ? 'active' : s.adminLevel >= 2 ? 'pending' : 'low'" :text="`Level ${s.adminLevel}`" /></td>
              <td>
                <div class="center" style="gap:4px;flex-wrap:wrap">
                  <span v-for="p in allPermissions" :key="p"
                    :class="['badge no-dot', s.permissions.includes(p) ? 'on' : '']"
                    :style="s.permissions.includes(p) ? 'background:var(--green-50);color:var(--accent)' : 'background:var(--surface-3);color:var(--muted)'"
                    @click="togglePermission(s, p)"
                  >{{ p }}</span>
                </div>
              </td>
              <td class="muted">{{ new Date(s.createdAt).toLocaleDateString() }}</td>
            </tr>
            <tr v-if="staff.length === 0">
              <td colspan="5" style="text-align:center;padding:40px;color:var(--muted)">No staff members yet.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Invite modal -->
      <Teleport to="body">
        <template v-if="showInvite">
          <div class="modal-scrim" @click="showInvite = false" />
          <div class="modal-wrap">
            <div class="modal-card" style="max-width:400px;width:100%">
              <div class="between" style="margin-bottom:20px">
                <h3 style="margin:0;font-size:17px;font-weight:800">Add staff member</h3>
                <button class="icon-btn" @click="showInvite = false"><AppIcon name="x" /></button>
              </div>
              <div style="display:flex;flex-direction:column;gap:14px">
                <div>
                  <label class="form-label">First name *</label>
                  <input v-model="inviteFirstName" type="text" class="form-input" placeholder="John" />
                </div>
                <div>
                  <label class="form-label">Last name *</label>
                  <input v-model="inviteLastName" type="text" class="form-input" placeholder="Doe" />
                </div>
                <div>
                  <label class="form-label">Email address *</label>
                  <input v-model="inviteEmail" type="email" class="form-input" placeholder="staff@kinta.com" />
                </div>
                <div>
                  <label class="form-label">Admin level</label>
                  <select v-model="inviteLevel" class="form-input">
                    <option :value="1">Level 1 — Basic</option>
                    <option :value="2">Level 2 — Manager</option>
                    <option :value="3">Level 3 — Super admin</option>
                  </select>
                </div>
              </div>
              <div class="between" style="margin-top:20px;gap:10px">
                <button class="btn btn-ghost" @click="showInvite = false">Cancel</button>
                <button class="btn btn-primary" :disabled="!inviteEmail.trim() || !inviteFirstName.trim() || !inviteLastName.trim() || inviting" @click="sendInvite">
                  {{ inviting ? 'Adding…' : 'Add staff' }}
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
</style>
