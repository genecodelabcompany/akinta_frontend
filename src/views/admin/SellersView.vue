<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type AdminSeller } from '@/services/admin'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const search = ref('')
const tab    = ref('All')
const tabs   = ['All','Active','Pending','Suspended']

const sellers = ref<AdminSeller[]>([])

const list = computed(() => {
  let r = sellers.value
  if (tab.value === 'Active') r = r.filter(s => s.isApproved && s.user.isActive)
  else if (tab.value === 'Pending') r = r.filter(s => !s.isApproved)
  else if (tab.value === 'Suspended') r = r.filter(s => !s.user.isActive)
  if (search.value) r = r.filter(s =>
    (s.store?.name || s.businessName || '').toLowerCase().includes(search.value.toLowerCase()) ||
    s.user.email.toLowerCase().includes(search.value.toLowerCase())
  )
  return r
})

const stats = computed(() => ({
  total: sellers.value.length,
  active: sellers.value.filter(s => s.isApproved && s.user.isActive).length,
  pending: sellers.value.filter(s => !s.isApproved).length,
  suspended: sellers.value.filter(s => !s.user.isActive).length,
}))

async function approve(seller: AdminSeller) {
  try {
    await api.patch(`/admin/sellers/${seller.id}/approve`)
    seller.isApproved = true
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to approve seller')
  }
}

async function suspend(seller: AdminSeller) {
  try {
    await api.patch(`/admin/sellers/${seller.id}/suspend`)
    seller.user.isActive = false
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to suspend seller')
  }
}

async function reinstate(seller: AdminSeller) {
  try {
    await api.patch(`/admin/sellers/${seller.id}/reinstate`)
    seller.user.isActive = true
    seller.isApproved = true
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to reinstate seller')
  }
}

import api from '@/services/api'

async function load() {
  loading.value = true
  error.value = ''
  try {
    sellers.value = await adminService.getSellers()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load sellers'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const planTint: Record<string, string> = { Pro: 'green', Starter: 'blue', Free: 'slate', Enterprise: 'gold' }

// ── Invite seller ─────────────────────────────────────────────────────────
const showInvite  = ref(false)
const inviteEmail = ref('')
const inviteName  = ref('')
const inviting    = ref(false)
const inviteDone  = ref(false)

async function sendInvite() {
  if (!inviteEmail.value.trim() || inviting.value) return
  inviting.value = true
  try {
    await api.post('/admin/sellers/invite', { email: inviteEmail.value, name: inviteName.value })
    inviteDone.value = true
    await new Promise(r => setTimeout(r, 1400))
    showInvite.value = false
    inviteDone.value = false
    inviteEmail.value = ''
    inviteName.value  = ''
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to send invite')
  } finally {
    inviting.value = false
  }
}
function closeInvite() { if (!inviting.value) showInvite.value = false }

// ── Seller detail drawer ───────────────────────────────────────────────────
const selectedSeller = ref<AdminSeller | null>(null)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading sellers…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load sellers</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Manage every business on KINTA</p>
        <button class="btn btn-primary" @click="showInvite = true"><AppIcon name="plus" :size="16" /> Invite seller</button>
      </div>

      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="bag"    tint="green"  label="Total sellers"    :value="String(stats.total)"   delta="—"  :up="true" />
        <StatCard icon="check"  tint="blue"   label="Active"           :value="String(stats.active)"  delta="—"  :up="true" />
        <StatCard icon="clock"  tint="gold"   label="Pending approval" :value="String(stats.pending)" delta="—"  :up="true" />
        <StatCard icon="x"      tint="rose"   label="Suspended"        :value="String(stats.suspended)" delta="—" :up="false" />
      </div>

      <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
        <div class="seg">
          <button v-for="t in tabs" :key="t" :class="tab===t?'on':''" @click="tab=t">{{ t }}</button>
        </div>
        <div class="search">
          <AppIcon name="search" :size="17" />
          <input v-model="search" placeholder="Search sellers…" />
        </div>
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr>
              <th>Store</th><th>Category</th><th>Plan</th>
              <th>Orders</th><th>Rating</th><th>Joined</th>
              <th>Status</th><th class="right">Revenue</th><th class="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in list" :key="s.id">
              <td>
                <div class="prod-cell">
                  <div :style="{width:'38px',height:'38px',borderRadius:'11px',background:TINTS.green[0],color:TINTS.green[1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'12px',flex:'0 0 38px'}">
                    {{ (s.store?.name || s.businessName || '?').split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
                  </div>
                  <div>
                    <div class="cell-strong">{{ s.store?.name || s.businessName || 'Unnamed' }}</div>
                    <div class="cell-mut">{{ s.user.email }}</div>
                  </div>
                </div>
              </td>
              <td>—</td>
              <td>
                <span class="badge no-dot" :style="{background:TINTS.green[0],color:TINTS.green[1]}">{{ s.isApproved ? 'Active' : 'Pending' }}</span>
              </td>
              <td>—</td>
              <td>—</td>
              <td class="muted">{{ new Date(s.createdAt).toLocaleDateString() }}</td>
              <td><AppBadge :status="s.isApproved && s.user.isActive ? 'active' : !s.isApproved ? 'pending' : 'suspended'" /></td>
              <td class="right cell-strong">—</td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button v-if="!s.isApproved" class="btn btn-primary btn-sm" @click="approve(s)">
                    <AppIcon name="check" :size="13" /> Approve
                  </button>
                  <button v-if="s.isApproved && s.user.isActive" class="btn btn-ghost btn-sm" style="color:var(--danger)" @click="suspend(s)">
                    Suspend
                  </button>
                  <button v-if="!s.user.isActive" class="btn btn-primary btn-sm" @click="reinstate(s)">
                    Reinstate
                  </button>
                  <button class="icon-btn" style="width:34px;height:34px" title="View profile" @click="selectedSeller = s">
                    <AppIcon name="eye" :size="15" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="list.length === 0">
              <td colspan="9" style="text-align:center;padding:40px;color:var(--muted)">No sellers found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ── Invite Seller Modal ───────────────────────────────────────────── -->
      <Teleport to="body">
        <template v-if="showInvite">
          <div class="modal-scrim" @click="closeInvite" />
          <div class="modal-wrap">
            <div class="modal-card" style="max-width:400px;width:100%">

              <div v-if="inviteDone" style="display:flex;flex-direction:column;align-items:center;text-align:center;padding:20px 12px 8px;gap:12px">
                <div style="width:62px;height:62px;border-radius:50%;background:var(--accent);display:grid;place-items:center;box-shadow:0 8px 24px rgba(22,163,74,.3)">
                  <AppIcon name="check" :size="28" style="color:#fff" />
                </div>
                <h3 style="margin:0;font-size:19px;font-weight:900;color:var(--ink)">Invite sent!</h3>
                <p class="muted" style="margin:0;font-size:13.5px">
                  An invitation email has been sent to <strong>{{ inviteEmail }}</strong>.
                </p>
              </div>

              <template v-else>
                <div class="between" style="margin-bottom:20px">
                  <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">Invite a seller</h3>
                  <button class="icon-btn" @click="closeInvite"><AppIcon name="x" /></button>
                </div>

                <div style="display:flex;flex-direction:column;gap:14px">
                  <div>
                    <label class="form-label">Business / Contact name</label>
                    <input v-model="inviteName" class="form-input" placeholder="e.g. Selina Stores" />
                  </div>
                  <div>
                    <label class="form-label">Email address *</label>
                    <input v-model="inviteEmail" type="email" class="form-input" placeholder="seller@example.com" />
                  </div>
                  <div style="padding:11px 14px;background:var(--green-50);border-radius:10px;font-size:12.5px;color:var(--muted);display:flex;align-items:flex-start;gap:8px">
                    <AppIcon name="mail" :size="14" style="color:var(--accent);flex:0 0 14px;margin-top:1px" />
                    <span>They'll receive a KINTA invite link with a 30-day free trial of the Pro plan.</span>
                  </div>
                </div>

                <div class="between" style="margin-top:20px;gap:10px">
                  <button class="btn btn-ghost" @click="closeInvite">Cancel</button>
                  <button
                    class="btn btn-primary"
                    :disabled="!inviteEmail.trim() || inviting"
                    @click="sendInvite"
                  >
                    <AppIcon v-if="inviting" name="sparkles" :size="15" />
                    <AppIcon v-else name="mail" :size="15" />
                    {{ inviting ? 'Sending…' : 'Send invite' }}
                  </button>
                </div>
              </template>

            </div>
          </div>
        </template>
      </Teleport>

      <!-- ── Seller Detail Drawer ──────────────────────────────────────────── -->
      <Teleport to="body">
        <div v-if="selectedSeller" class="drawer-scrim open" @click="selectedSeller = null" />
        <div v-if="selectedSeller" class="drawer open" style="width:360px">
          <div class="drawer-head">
            <h3>Seller profile</h3>
            <button class="icon-btn" @click="selectedSeller = null"><AppIcon name="x" /></button>
          </div>
          <div class="drawer-body" style="padding:24px">
            <div style="text-align:center;margin-bottom:24px">
              <div :style="{width:'72px',height:'72px',borderRadius:'18px',background:TINTS.green[0],color:TINTS.green[1],display:'grid',placeItems:'center',fontWeight:900,fontSize:'22px',margin:'0 auto 12px',fontFamily:'var(--font-head)'}">
                {{ (selectedSeller.store?.name || selectedSeller.businessName || '?').split(' ').map((w:string) => w[0]).slice(0,2).join('') }}
              </div>
              <div style="font-size:18px;font-weight:800;color:var(--ink)">{{ selectedSeller.store?.name || selectedSeller.businessName || 'Unnamed' }}</div>
              <div style="font-size:13px;color:var(--muted);margin:4px 0 8px">{{ selectedSeller.user.email }}</div>
              <AppBadge :status="selectedSeller.isApproved && selectedSeller.user.isActive ? 'active' : !selectedSeller.isApproved ? 'pending' : 'suspended'" />
            </div>

            <div style="display:flex;flex-direction:column;gap:10px">
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <span class="muted">KYC Status</span>
                <span class="cell-strong">{{ selectedSeller.kycStatus || '—' }}</span>
              </div>
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <span class="muted">Joined</span>
                <span class="cell-strong">{{ new Date(selectedSeller.createdAt).toLocaleDateString() }}</span>
              </div>
            </div>

            <!-- KYC Documents -->
            <template v-if="selectedSeller.kycDocuments">
              <div style="margin-top:20px">
                <h4 style="font-size:13px;font-weight:700;color:var(--ink);margin:0 0 10px">KYC Documents</h4>
                <div style="display:flex;flex-direction:column;gap:8px">
                  <div v-if="selectedSeller.kycDocuments.idType" class="between" style="padding:10px 12px;background:var(--surface-2);border-radius:8px">
                    <span class="muted" style="font-size:12.5px">ID Type</span>
                    <span class="cell-strong" style="font-size:12.5px;text-transform:capitalize">{{ selectedSeller.kycDocuments.idType }}</span>
                  </div>
                  <div v-if="selectedSeller.kycDocuments.idNumber" class="between" style="padding:10px 12px;background:var(--surface-2);border-radius:8px">
                    <span class="muted" style="font-size:12.5px">ID Number</span>
                    <span class="cell-strong" style="font-size:12.5px">{{ selectedSeller.kycDocuments.idNumber }}</span>
                  </div>
                  <div v-if="selectedSeller.kycDocuments.tin" class="between" style="padding:10px 12px;background:var(--surface-2);border-radius:8px">
                    <span class="muted" style="font-size:12.5px">TIN</span>
                    <span class="cell-strong" style="font-size:12.5px">{{ selectedSeller.kycDocuments.tin }}</span>
                  </div>
                  <div v-if="selectedSeller.kycDocuments.regNumber" class="between" style="padding:10px 12px;background:var(--surface-2);border-radius:8px">
                    <span class="muted" style="font-size:12.5px">Reg Number</span>
                    <span class="cell-strong" style="font-size:12.5px">{{ selectedSeller.kycDocuments.regNumber }}</span>
                  </div>
                  <div v-if="selectedSeller.kycDocuments.documentUrl" class="between" style="padding:10px 12px;background:var(--surface-2);border-radius:8px">
                    <span class="muted" style="font-size:12.5px">Document</span>
                    <a :href="selectedSeller.kycDocuments.documentUrl" target="_blank" rel="noopener" style="font-size:12.5px;color:var(--accent);text-decoration:underline;display:flex;align-items:center;gap:4px">
                      <AppIcon name="external-link" :size="13" /> View
                    </a>
                  </div>
                  <div v-if="selectedSeller.kycDocuments.submittedAt" class="between" style="padding:10px 12px;background:var(--surface-2);border-radius:8px">
                    <span class="muted" style="font-size:12.5px">Submitted</span>
                    <span class="cell-strong" style="font-size:12.5px">{{ new Date(selectedSeller.kycDocuments.submittedAt).toLocaleDateString() }}</span>
                  </div>
                </div>
              </div>
            </template>


            <div style="display:flex;flex-direction:column;gap:8px;margin-top:24px">
              <button v-if="!selectedSeller.isApproved" class="btn btn-primary" style="width:100%;justify-content:center" @click="approve(selectedSeller)">
                <AppIcon name="check" :size="15" /> Approve seller
              </button>
              <button v-if="selectedSeller.isApproved && selectedSeller.user.isActive" class="btn btn-ghost" style="width:100%;justify-content:center;color:#dc2626;border-color:#fecaca" @click="suspend(selectedSeller)">
                Suspend seller
              </button>
              <button v-if="!selectedSeller.user.isActive" class="btn btn-primary" style="width:100%;justify-content:center" @click="reinstate(selectedSeller)">
                Reinstate seller
              </button>
              <button class="btn btn-ghost" style="width:100%;justify-content:center" @click="selectedSeller = null">Close</button>
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
