<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { adminService, type SubscriptionData } from '@/services/admin'
import api from '@/services/api'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const loading = ref(true)
const error   = ref('')

const data = ref<SubscriptionData>({ subscriptions: [], plans: [] })

// ─── Plan CRUD ────────────────────────────────────────────────────────────────
const showPlanModal = ref(false)
const editingPlan   = ref<any>(null)
const planForm = ref({
  name: '', displayName: '', price: 0, currency: 'GHS',
  interval: 'MONTHLY', trialDays: 0,
  maxProducts: 10, transactionFee: 0,
  features: '', limits: '',
  isActive: true, sortOrder: 0,
})

function openNewPlan() {
  editingPlan.value = null
  planForm.value = { name: '', displayName: '', price: 0, currency: 'GHS', interval: 'MONTHLY', trialDays: 0, maxProducts: 10, transactionFee: 0, features: '', limits: '', isActive: true, sortOrder: 0 }
  showPlanModal.value = true
}

function openEditPlan(p: any) {
  editingPlan.value = p
  planForm.value = {
    name: p.name, displayName: p.displayName || '', price: Number(p.price),
    currency: p.currency || 'GHS', interval: p.interval || 'MONTHLY',
    trialDays: p.trialDays || 0, maxProducts: p.maxProducts || 10,
    transactionFee: p.transactionFee || 0,
    features: Array.isArray(p.features) ? p.features.join(', ') : (p.features || ''),
    limits: typeof p.limits === 'object' ? JSON.stringify(p.limits) : (p.limits || '{}'),
    isActive: p.isActive ?? true, sortOrder: p.sortOrder || 0,
  }
  showPlanModal.value = true
}

async function savePlan() {
  const payload = {
    ...planForm.value,
    price: Number(planForm.value.price),
    trialDays: Number(planForm.value.trialDays),
    maxProducts: Number(planForm.value.maxProducts),
    transactionFee: Number(planForm.value.transactionFee),
    sortOrder: Number(planForm.value.sortOrder),
    features: planForm.value.features.split(',').map((s: string) => s.trim()).filter(Boolean),
    limits: (() => { try { return JSON.parse(planForm.value.limits) } catch { return {} } })(),
  }
  try {
    if (editingPlan.value) {
      await api.patch(`/admin/subscriptions/plans/${editingPlan.value.id}`, payload)
    } else {
      await api.post('/admin/subscriptions/plans', payload)
    }
    showPlanModal.value = false
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to save plan')
  }
}

async function togglePlan(plan: any) {
  try {
    await api.patch(`/admin/subscriptions/plans/${plan.id}`, { isActive: !plan.isActive })
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to toggle plan')
  }
}

// ─── Subscription actions ─────────────────────────────────────────────────────
async function cancelSubscription(sub: any) {
  if (!confirm(`Cancel subscription for ${sub.store?.name || sub.storeId}?`)) return
  try {
    await api.patch(`/admin/subscriptions/${sub.id}/cancel`, { reason: 'Cancelled by admin' })
    await load()
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to cancel subscription')
  }
}

// ─── Billing records ──────────────────────────────────────────────────────────
const billingSub = ref<any>(null)
const billingRecords = ref<any[]>([])
const loadingBilling = ref(false)

async function viewBilling(sub: any) {
  billingSub.value = sub
  loadingBilling.value = true
  try {
    const { data: res } = await api.get(`/admin/subscriptions/${sub.id}/billing`)
    billingRecords.value = res.data || res
  } catch {
    billingRecords.value = []
  } finally {
    loadingBilling.value = false
  }
}

// ─── Load ─────────────────────────────────────────────────────────────────────
async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await adminService.getSubscriptions()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load subscriptions'
  } finally {
    loading.value = false
  }
}

onMounted(load)

// ─── Computed ─────────────────────────────────────────────────────────────────
const totalMonthly = computed(() => {
  const active = data.value.subscriptions.filter(s => s.status === 'ACTIVE' || s.status === 'TRIALING')
  return active.reduce((s, sub) => s + Number(sub.plan?.price || 0), 0)
})
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading subscriptions…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load subscriptions</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <!-- Header -->
      <div class="between" style="margin-bottom:20px">
        <div>
          <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">
            {{ data.subscriptions.length }} subscriptions · 
            <strong>{{ data.subscriptions.filter(s => s.status === 'ACTIVE').length }}</strong> active ·
            ~{{ totalMonthly.toLocaleString() }} GHS/mo MRR
          </p>
        </div>
        <div class="center" style="gap:8px">
          <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
          <button class="btn btn-primary" @click="openNewPlan"><AppIcon name="plus" :size="16" /> New plan</button>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <div class="card card-pad" style="text-align:center">
          <div class="muted" style="font-size:12px">Total plans</div>
          <div class="cell-strong" style="font-size:24px">{{ data.plans.length }}</div>
        </div>
        <div class="card card-pad" style="text-align:center">
          <div class="muted" style="font-size:12px">Active subscriptions</div>
          <div class="cell-strong" style="font-size:24px;color:var(--green)">{{ data.subscriptions.filter(s => s.status === 'ACTIVE').length }}</div>
        </div>
        <div class="card card-pad" style="text-align:center">
          <div class="muted" style="font-size:12px">Trialing</div>
          <div class="cell-strong" style="font-size:24px;color:var(--gold)">{{ data.subscriptions.filter(s => s.status === 'TRIALING').length }}</div>
        </div>
        <div class="card card-pad" style="text-align:center">
          <div class="muted" style="font-size:12px">Cancelled / expired</div>
          <div class="cell-strong" style="font-size:24px;color:var(--muted)">{{ data.subscriptions.filter(s => s.status === 'CANCELLED' || s.status === 'EXPIRED').length }}</div>
        </div>
      </div>

      <!-- Subscription Plans -->
      <div class="card card-pad" style="margin-bottom:var(--gap)">
        <div class="card-head">
          <h3>Subscription Plans</h3>
          <span class="muted" style="font-size:13px">Manage pricing tiers and feature sets.</span>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Plan</th><th>Price</th><th>Interval</th><th>Features</th><th>Subscribers</th><th>Status</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in data.plans" :key="p.id">
              <td>
                <div class="cell-strong">{{ p.displayName || p.name }}</div>
                <div class="muted" style="font-size:11px">{{ p.name }}</div>
              </td>
              <td class="cell-strong">{{ Number(p.price).toLocaleString() }} {{ p.currency || 'GHS' }}</td>
              <td class="muted">{{ p.interval }}</td>
              <td>
                <div class="center" style="gap:4px;flex-wrap:wrap">
                  <span v-for="f in (Array.isArray(p.features) ? p.features.slice(0, 3) : [])" :key="f" class="badge badge-soft">{{ f }}</span>
                  <span v-if="Array.isArray(p.features) && p.features.length > 3" class="muted" style="font-size:11px">+{{ p.features.length - 3 }}</span>
                </div>
              </td>
              <td>{{ p._count?.subscriptions || 0 }}</td>
              <td><AppBadge :status="p.isActive ? 'ACTIVE' : 'INACTIVE'" /></td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button class="btn btn-ghost btn-sm" @click="openEditPlan(p)"><AppIcon name="edit" :size="13" /></button>
                  <button class="btn btn-ghost btn-sm" @click="togglePlan(p)">
                    <AppIcon :name="p.isActive ? 'pause' : 'play'" :size="13" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="data.plans.length === 0">
              <td colspan="7" style="text-align:center;padding:40px;color:var(--muted)">No plans yet. Create your first subscription plan.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Active Subscriptions -->
      <div class="card card-pad">
        <div class="card-head">
          <h3>All Subscriptions</h3>
          <span class="muted" style="font-size:13px">Seller subscriptions across all stores.</span>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Store</th><th>Plan</th><th>Status</th><th>Period</th><th>Amount</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in data.subscriptions" :key="s.id">
              <td class="cell-strong">{{ s.store?.name || s.storeId }}</td>
              <td>{{ s.plan?.displayName || s.plan?.name || '—' }}</td>
              <td><AppBadge :status="s.status" /></td>
              <td class="muted" style="font-size:12px">
                <div v-if="s.currentPeriodStart && s.currentPeriodEnd">
                  {{ new Date(s.currentPeriodStart).toLocaleDateString() }} – {{ new Date(s.currentPeriodEnd).toLocaleDateString() }}
                </div>
                <span v-else>—</span>
              </td>
              <td class="cell-strong">{{ s.plan ? Number(s.plan.price).toLocaleString() + ' GHS' : '—' }}</td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button class="btn btn-ghost btn-sm" @click="viewBilling(s)" title="View billing history"><AppIcon name="receipt" :size="13" /></button>
                  <button v-if="s.status === 'ACTIVE' || s.status === 'TRIALING'" class="btn btn-ghost btn-sm" style="color:var(--danger)" @click="cancelSubscription(s)" title="Cancel subscription"><AppIcon name="x" :size="13" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="data.subscriptions.length === 0">
              <td colspan="6" style="text-align:center;padding:40px;color:var(--muted)">No subscriptions yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ─── Plan Modal ──────────────────────────────────────────────────────── -->
    <Teleport to="body">
      <div v-if="showPlanModal" class="drawer-scrim open" @click="showPlanModal = false" />
      <div v-if="showPlanModal" class="drawer open" style="max-width:520px">
        <div class="drawer-head">
          <h3>{{ editingPlan ? 'Edit Plan' : 'New Plan' }}</h3>
          <button class="icon-btn" @click="showPlanModal = false"><AppIcon name="x" /></button>
        </div>
        <div class="drawer-body">
          <div class="form-group">
            <label>Plan name (slug)</label>
            <input v-model="planForm.name" class="form-input" placeholder="e.g. starter" />
          </div>
          <div class="form-group">
            <label>Display name</label>
            <input v-model="planForm.displayName" class="form-input" placeholder="e.g. Starter Plan" />
          </div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
            <div class="form-group">
              <label>Price</label>
              <input v-model.number="planForm.price" type="number" class="form-input" min="0" />
            </div>
            <div class="form-group">
              <label>Currency</label>
              <select v-model="planForm.currency" class="form-input">
                <option value="GHS">GHS</option>
                <option value="NGN">NGN</option>
                <option value="KES">KES</option>
                <option value="ZAR">ZAR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
            <div class="form-group">
              <label>Interval</label>
              <select v-model="planForm.interval" class="form-input">
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
                <option value="QUARTERLY">Quarterly</option>
              </select>
            </div>
            <div class="form-group">
              <label>Trial days</label>
              <input v-model.number="planForm.trialDays" type="number" class="form-input" min="0" />
            </div>
          </div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
            <div class="form-group">
              <label>Max products</label>
              <input v-model.number="planForm.maxProducts" type="number" class="form-input" min="1" />
            </div>
            <div class="form-group">
              <label>Transaction fee %</label>
              <input v-model.number="planForm.transactionFee" type="number" class="form-input" min="0" step="0.1" />
            </div>
          </div>
          <div class="form-group">
            <label>Features (comma-separated)</label>
            <input v-model="planForm.features" class="form-input" placeholder="e.g. Unlimited products, Analytics, WhatsApp" />
          </div>
          <div class="form-group">
            <label>Limits (JSON)</label>
            <input v-model="planForm.limits" class="form-input" placeholder='e.g. {"storage": "1GB"}' />
          </div>
          <div class="form-group">
            <label>Sort order</label>
            <input v-model.number="planForm.sortOrder" type="number" class="form-input" min="0" />
          </div>
          <div class="form-group" style="display:flex;align-items:center;gap:10px">
            <input v-model="planForm.isActive" type="checkbox" id="planActive" />
            <label for="planActive" style="margin:0">Active</label>
          </div>
          <div class="center" style="gap:10px;margin-top:16px">
            <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="showPlanModal = false">Cancel</button>
            <button class="btn btn-primary" style="flex:1;justify-content:center" @click="savePlan">{{ editingPlan ? 'Update' : 'Create' }}</button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ─── Billing Records Modal ───────────────────────────────────────────── -->
    <Teleport to="body">
      <div v-if="billingSub" class="drawer-scrim open" @click="billingSub = null" />
      <div v-if="billingSub" class="drawer open" style="max-width:480px">
        <div class="drawer-head">
          <h3>Billing History</h3>
          <button class="icon-btn" @click="billingSub = null"><AppIcon name="x" /></button>
        </div>
        <div class="drawer-body">
          <p class="muted" style="margin-bottom:16px">
            Subscription for <strong>{{ billingSub.store?.name || billingSub.storeId }}</strong>
            · {{ billingSub.plan?.displayName || billingSub.plan?.name }}
          </p>
          <div v-if="loadingBilling" class="center" style="padding:40px 0">
            <div class="spinner" />
          </div>
          <table v-else class="tbl">
            <thead>
              <tr><th>Period</th><th>Amount</th><th>Status</th><th>Reference</th></tr>
            </thead>
            <tbody>
              <tr v-for="r in billingRecords" :key="r.id">
                <td class="muted" style="font-size:12px">
                  {{ new Date(r.periodStart).toLocaleDateString() }} – {{ new Date(r.periodEnd).toLocaleDateString() }}
                </td>
                <td class="cell-strong">{{ Number(r.amount).toLocaleString() }} {{ r.currency }}</td>
                <td><AppBadge :status="r.status" /></td>
                <td class="muted" style="font-size:11px">{{ r.paystackRef || '—' }}</td>
              </tr>
              <tr v-if="billingRecords.length === 0">
                <td colspan="4" style="text-align:center;padding:30px;color:var(--muted)">No billing records yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
.badge-soft { display:inline-flex; padding:2px 8px; border-radius:var(--r-sm); background:var(--surface-2); font-size:11px; color:var(--muted); }
</style>
