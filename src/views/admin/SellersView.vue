<script setup lang="ts">
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const search = ref('')
const tab = ref('All')
const tabs = ['All', 'Active', 'Pending', 'Suspended']
const raw = ref<any[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)

const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

const sellers = computed(() =>
  raw.value.map((s) => ({
    id: s.store?.id || null,
    name: s.store?.name || s.businessName || `${s.user?.firstName ?? ''} ${s.user?.lastName ?? ''}`.trim(),
    cat: s.businessType || '—',
    plan: s.tier || 'STANDARD',
    orders: s.totalOrders || 0,
    rating: Number(s.store?.isVerified ? 5 : 0),
    joined: s.user?.createdAt ? new Date(s.user.createdAt).toLocaleDateString() : '—',
    status: s.store ? String(s.store.status).toLowerCase() : s.isApproved ? 'active' : 'pending',
    rev: Number(s.totalRevenue || 0),
    tint: tintFor(s.id),
  })),
)

const list = computed(() => {
  let r = tab.value === 'All' ? sellers.value : sellers.value.filter((s) => s.status === tab.value.toLowerCase())
  if (search.value) r = r.filter((s) => s.name.toLowerCase().includes(search.value.toLowerCase()))
  return r
})

const counts = computed(() => ({
  total: sellers.value.length,
  active: sellers.value.filter((s) => s.status === 'active').length,
  pending: sellers.value.filter((s) => s.status === 'pending').length,
  suspended: sellers.value.filter((s) => s.status === 'suspended').length,
}))

async function load() {
  loading.value = true
  try {
    raw.value = (await adminService.sellers()) || []
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function approve(storeId: string | null) {
  if (!storeId) return toast.error('This seller has no store to approve yet')
  busy.value = storeId
  try {
    await adminService.verifyStore(storeId)
    toast.success('Store approved & verified')
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = null
  }
}

const planTint: Record<string, string> = { PRO: 'green', STARTER: 'blue', FREE: 'slate', STANDARD: 'slate', ENTERPRISE: 'gold' }
function planTintOf(p: string) { return planTint[p] || 'slate' }

/* ── Invite seller ─────────────────────────────────────────── */
const showInvite = ref(false)
const inviting = ref(false)
const invite = reactive({ firstName: '', lastName: '', email: '', phone: '', password: '' })
const inviteResult = ref<{ email: string; tempPassword?: string } | null>(null)

function openInvite() {
  Object.assign(invite, { firstName: '', lastName: '', email: '', phone: '', password: '' })
  inviteResult.value = null
  showInvite.value = true
}

async function submitInvite() {
  if (!invite.firstName.trim() || !invite.lastName.trim() || !invite.email.trim()) {
    return toast.error('First name, last name and email are required')
  }
  inviting.value = true
  try {
    const res = await adminService.inviteSeller({
      firstName: invite.firstName.trim(),
      lastName: invite.lastName.trim(),
      email: invite.email.trim(),
      phone: invite.phone || undefined,
      password: invite.password || undefined,
    })
    inviteResult.value = { email: invite.email.trim(), tempPassword: res?.tempPassword }
    toast.success('Seller account created')
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    inviting.value = false
  }
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Manage every business on KINTA</p>
      <button class="btn btn-primary" @click="openInvite"><AppIcon name="plus" :size="16" /> Invite seller</button>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="bag"    tint="green"  label="Total sellers"    :value="String(counts.total)"     delta="" :up="true" />
      <StatCard icon="check"  tint="blue"   label="Active"           :value="String(counts.active)"    delta="" :up="true" />
      <StatCard icon="clock"  tint="gold"   label="Pending approval" :value="String(counts.pending)"   delta="" :up="true" />
      <StatCard icon="x"      tint="rose"   label="Suspended"        :value="String(counts.suspended)" delta="" :up="false" />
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
          <tr v-for="(s, i) in list" :key="s.id || i">
            <td>
              <div class="prod-cell">
                <div :style="{width:'38px',height:'38px',borderRadius:'11px',background:TINTS[s.tint][0],color:TINTS[s.tint][1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'12px',flex:'0 0 38px'}">
                  {{ s.name.split(' ').map((w:string)=>w[0]).slice(0,2).join('') }}
                </div>
                <div>
                  <div class="cell-strong">{{ s.name }}</div>
                  <div class="cell-mut">{{ s.orders.toLocaleString() }} orders</div>
                </div>
              </div>
            </td>
            <td>{{ s.cat }}</td>
            <td>
              <span class="badge no-dot" :style="{background:TINTS[planTintOf(s.plan)][0],color:TINTS[planTintOf(s.plan)][1]}">{{ s.plan }}</span>
            </td>
            <td>{{ s.orders.toLocaleString() }}</td>
            <td>
              <div class="center" style="gap:4px">
                <AppIcon name="star" :size="13" style="color:#F59E0B" />
                {{ s.rating }}
              </div>
            </td>
            <td class="muted">{{ s.joined }}</td>
            <td><AppBadge :status="s.status" /></td>
            <td class="right cell-strong">{{ fmt(s.rev, {decimals:0}) }}</td>
            <td class="right">
              <div class="center" style="gap:6px;justify-content:flex-end">
                <button v-if="s.status!=='active'" class="btn btn-primary btn-sm" :disabled="busy===s.id" @click="approve(s.id)">
                  <AppIcon name="check" :size="13" /> Approve
                </button>
                <span v-else class="muted" style="font-size:12.5px">Verified</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Invite seller modal -->
    <Teleport to="body">
    <div v-if="showInvite" class="sv-overlay" @click.self="showInvite = false">
      <div class="sv-modal">
        <template v-if="!inviteResult">
          <h3 style="margin:0 0 4px">Invite seller</h3>
          <p class="muted" style="margin:0 0 16px;font-size:13px">Create a seller account. Leave the password blank to auto-generate a temporary one.</p>
          <div style="display:flex;gap:12px">
            <div class="sv-fg" style="flex:1"><label>First name</label><input v-model="invite.firstName" class="form-input" /></div>
            <div class="sv-fg" style="flex:1"><label>Last name</label><input v-model="invite.lastName" class="form-input" /></div>
          </div>
          <div class="sv-fg"><label>Email</label><input v-model="invite.email" type="email" class="form-input" placeholder="seller@example.com" /></div>
          <div class="sv-fg"><label>Phone (optional)</label><input v-model="invite.phone" class="form-input" placeholder="+233…" /></div>
          <div class="sv-fg"><label>Password (optional)</label><input v-model="invite.password" class="form-input" placeholder="Auto-generated if blank" /></div>
          <div class="center" style="gap:10px;justify-content:flex-end;margin-top:8px">
            <button class="btn btn-ghost" @click="showInvite = false">Cancel</button>
            <button class="btn btn-primary" :disabled="inviting" @click="submitInvite">{{ inviting ? 'Creating…' : 'Create seller' }}</button>
          </div>
        </template>
        <template v-else>
          <h3 style="margin:0 0 10px">✅ Seller created</h3>
          <p class="muted" style="margin:0 0 12px;font-size:13.5px">Share these credentials with the seller:</p>
          <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;font-size:14px">
            <div><strong>Email:</strong> {{ inviteResult.email }}</div>
            <div v-if="inviteResult.tempPassword" style="margin-top:6px"><strong>Temp password:</strong> <code>{{ inviteResult.tempPassword }}</code></div>
            <div v-else style="margin-top:6px" class="muted">Password: (as you set it)</div>
          </div>
          <div class="center" style="gap:10px;justify-content:flex-end;margin-top:16px">
            <button class="btn btn-ghost" @click="openInvite">Add another</button>
            <button class="btn btn-primary" @click="showInvite = false">Done</button>
          </div>
        </template>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.sv-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.sv-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 460px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.sv-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.sv-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
</style>
