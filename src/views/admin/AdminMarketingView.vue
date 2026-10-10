<script setup lang="ts">
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const raw = ref<any[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)

const showCreate = ref(false)
const creating = ref(false)
const form = reactive({ code: '', name: '', type: 'PERCENTAGE', value: 0, maxUses: 0, validUntil: '' })

function openCreate() {
  Object.assign(form, { code: '', name: '', type: 'PERCENTAGE', value: 0, maxUses: 0, validUntil: '' })
  showCreate.value = true
}

async function create() {
  if (!form.code.trim() || !form.name.trim()) return toast.error('Code and name are required')
  if (!form.value || form.value <= 0) return toast.error('Enter a valid value')
  creating.value = true
  try {
    await adminService.createPromotion({
      code: form.code.trim(),
      name: form.name.trim(),
      type: form.type,
      value: Number(form.value),
      maxUses: form.maxUses ? Number(form.maxUses) : undefined,
      validUntil: form.validUntil || undefined,
      isActive: true,
    })
    toast.success('Promotion created')
    showCreate.value = false
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    creating.value = false
  }
}

async function toggle(id: string, current: boolean) {
  busy.value = id
  try {
    await adminService.togglePromotion(id, !current)
    toast.success(!current ? 'Promotion activated' : 'Promotion deactivated')
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = null
  }
}

const promos = computed(() =>
  raw.value.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    type: p.type,
    value: Number(p.value),
    used: p.usedCount || 0,
    maxUses: p.maxUses,
    active: p.isActive,
    validUntil: p.validUntil ? new Date(p.validUntil).toLocaleDateString() : '—',
  })),
)
const activeCount = computed(() => promos.value.filter((p) => p.active).length)
const totalRedemptions = computed(() => promos.value.reduce((s, p) => s + p.used, 0))

async function load() {
  loading.value = true
  try { raw.value = (await adminService.promotions()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Promotions, coupons and campaigns</p>
      <div class="center" style="gap:10px">
        <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
        <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> New promotion</button>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <StatCard icon="megaphone" tint="rose" label="Total promotions" :value="String(promos.length)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Active" :value="String(activeCount)" delta="" :up="true" />
      <StatCard icon="tag" tint="gold" label="Redemptions" :value="String(totalRedemptions)" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!promos.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppIcon name="megaphone" :size="40" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No promotions yet</h3>
      <p class="cell-mut" style="margin:0 0 18px">Create a discount code or campaign to get started.</p>
      <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> New promotion</button>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Code</th><th>Name</th><th>Type</th><th class="right">Value</th><th>Uses</th><th>Status</th><th class="right">Valid until</th><th class="right">Action</th></tr></thead>
        <tbody>
          <tr v-for="p in promos" :key="p.id">
            <td><span class="cell-strong" style="font-family:ui-monospace,monospace">{{ p.code }}</span></td>
            <td>{{ p.name }}</td>
            <td class="muted">{{ p.type }}</td>
            <td class="right cell-strong">{{ p.type === 'PERCENTAGE' ? p.value + '%' : fmt(p.value) }}</td>
            <td>{{ p.used }}{{ p.maxUses ? ' / ' + p.maxUses : '' }}</td>
            <td><AppBadge :status="p.active ? 'active' : 'Inactive'" /></td>
            <td class="right muted">{{ p.validUntil }}</td>
            <td class="right">
              <button class="btn btn-ghost btn-sm" :disabled="busy === p.id" @click="toggle(p.id, p.active)">{{ p.active ? 'Deactivate' : 'Activate' }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create promotion modal -->
    <Teleport to="body">
    <div v-if="showCreate" class="mk-overlay" @click.self="showCreate = false">
      <div class="mk-modal">
        <h3 style="margin:0 0 4px">New promotion</h3>
        <p class="muted" style="margin:0 0 16px;font-size:13px">Create a platform-wide discount code.</p>
        <div style="display:flex;gap:12px">
          <div class="mk-fg" style="flex:1"><label>Code</label><input v-model="form.code" class="form-input" placeholder="WELCOME10" style="text-transform:uppercase" /></div>
          <div class="mk-fg" style="flex:1"><label>Name</label><input v-model="form.name" class="form-input" placeholder="Welcome discount" /></div>
        </div>
        <div style="display:flex;gap:12px">
          <div class="mk-fg" style="flex:1">
            <label>Type</label>
            <select v-model="form.type" class="form-input"><option value="PERCENTAGE">Percentage (%)</option><option value="FIXED">Fixed amount</option></select>
          </div>
          <div class="mk-fg" style="flex:1"><label>{{ form.type === 'PERCENTAGE' ? 'Percent off' : 'Amount off' }}</label><input v-model.number="form.value" type="number" min="0" class="form-input" /></div>
        </div>
        <div style="display:flex;gap:12px">
          <div class="mk-fg" style="flex:1"><label>Max uses (optional)</label><input v-model.number="form.maxUses" type="number" min="0" class="form-input" placeholder="Unlimited" /></div>
          <div class="mk-fg" style="flex:1"><label>Valid until (optional)</label><input v-model="form.validUntil" type="date" class="form-input" /></div>
        </div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-ghost" @click="showCreate = false">Cancel</button>
          <button class="btn btn-primary" :disabled="creating" @click="create">{{ creating ? 'Creating…' : 'Create promotion' }}</button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.mk-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.mk-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 480px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.mk-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.mk-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
</style>
