<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type AdminDispute } from '@/services/admin'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import api from '@/services/api'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')

const disputes = ref<AdminDispute[]>([])

const resolvingId = ref<string | null>(null)
const showResolveModal = ref(false)
const resolveDisputeId = ref('')
const resolutionStatus = ref<'RESOLVED_BUYER' | 'RESOLVED_SELLER' | 'CLOSED'>('RESOLVED_BUYER')
const resolutionNotes = ref('')

function openResolveModal(id: string) {
  resolveDisputeId.value = id
  resolutionStatus.value = 'RESOLVED_BUYER'
  resolutionNotes.value = ''
  showResolveModal.value = true
}

async function confirmResolve() {
  if (!resolutionNotes.value.trim()) {
    alert('Please provide resolution notes')
    return
  }
  resolvingId.value = resolveDisputeId.value
  try {
    await api.patch(`/admin/disputes/${resolveDisputeId.value}/resolve`, {
      resolutionStatus: resolutionStatus.value,
      resolutionNotes: resolutionNotes.value,
    })
    const d = disputes.value.find(d => d.id === resolveDisputeId.value)
    if (d) d.status = 'resolved'
    showResolveModal.value = false
  } catch (e: any) {
    alert(e?.response?.data?.message || 'Failed to resolve dispute')
  } finally {
    resolvingId.value = null
  }
}


async function load() {
  loading.value = true
  error.value = ''
  try {
    disputes.value = await adminService.getDisputes()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load disputes'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const openCases = computed(() => disputes.value.filter(d => d.status === 'open').length)
// Money arrives as a Decimal string from the API — coerce before summing so the
// total can never become NaN through string concatenation.
const totalDisputed = computed(() =>
  disputes.value.reduce((s, d) => s + Number(d.order?.totalAmount ?? 0), 0),
)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading disputes…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load disputes</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">
          {{ openCases }} open cases requiring resolution
        </p>
        <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
      </div>

      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="help"  tint="rose"   label="Open cases"      :value="String(openCases)" delta="—" :up="false" />
        <StatCard icon="clock" tint="gold"   label="Avg. resolution" value="—"   delta="—" :up="true" />
        <StatCard icon="check" tint="green"  label="Resolved"        :value="String(disputes.filter(d => d.status === 'resolved').length)" delta="—" :up="true" />
        <StatCard icon="dollar"tint="violet" label="Funds in dispute":value="fmt(totalDisputed,{decimals:0})" delta="—" :up="true" />
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Case</th><th>Order</th><th>Status</th><th class="right">Amount</th><th class="right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="d in disputes" :key="d.id">
              <td class="cell-strong">{{ d.id }}</td>
              <td class="muted">#{{ d.order?.orderNumber || '—' }}</td>
              <td><AppBadge :status="d.status" /></td>
              <td class="right cell-strong">{{ fmt(d.order?.totalAmount || 0) }}</td>
              <td class="right">
                <div v-if="d.status !== 'resolved'" class="center" style="gap:6px;justify-content:flex-end">
                  <button class="btn btn-primary btn-sm" @click="openResolveModal(d.id)">
                    <AppIcon name="check" :size="13" /> Resolve
                  </button>

                </div>
                <span v-else class="muted" style="font-size:12.5px">Closed</span>
              </td>
            </tr>
            <tr v-if="disputes.length === 0">
              <td colspan="5" style="text-align:center;padding:40px;color:var(--muted)">No disputes found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- Resolve Dispute Modal -->
    <Teleport to="body">
      <div v-if="showResolveModal" class="modal-overlay" @click.self="showResolveModal = false">
        <div class="modal card card-pad" style="max-width:480px;width:100%">
          <h3 style="margin:0 0 16px">Resolve Dispute</h3>
          <div style="display:flex;flex-direction:column;gap:12px">
            <label style="font-weight:500;font-size:13px">Resolution</label>
            <select v-model="resolutionStatus" class="input">
              <option value="RESOLVED_BUYER">Refund to Buyer</option>
              <option value="RESOLVED_SELLER">Release to Seller</option>
              <option value="CLOSED">Close (no action)</option>
            </select>
            <label style="font-weight:500;font-size:13px">Notes</label>
            <textarea v-model="resolutionNotes" class="input" rows="3" placeholder="Explain the resolution..." />
            <div class="between" style="margin-top:8px">
              <button class="btn btn-ghost" @click="showResolveModal = false">Cancel</button>
              <button class="btn btn-primary" :disabled="resolvingId !== null" @click="confirmResolve">
                {{ resolvingId ? 'Resolving…' : 'Confirm Resolution' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
.modal-overlay { position:fixed;inset:0;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;z-index:1000; }
.modal { background:var(--card-bg);border-radius:12px;padding:24px; }
</style>

