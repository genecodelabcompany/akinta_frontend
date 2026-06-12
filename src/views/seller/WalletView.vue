<script setup lang="ts">
import { ref, reactive, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { walletService } from '@/services/wallet'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const wallets = ref<any[]>([])
const txns = ref<any[]>([])
const loading = ref(false)
const activeFilter = ref('All')
const filters = ['All', 'Income', 'Expenses', 'Payouts']

const sellerWallet = computed(() => wallets.value.find((w) => w.type === 'SELLER' && w.currency === 'GHS') || wallets.value.find((w) => w.type === 'SELLER'))
const referralWallet = computed(() => wallets.value.find((w) => w.type === 'REFERRAL' && w.currency === 'GHS'))
const balance = computed(() => Number(sellerWallet.value?.balance || 0))
const referralBalance = computed(() => Number(referralWallet.value?.balance || 0))

const IN_TYPES = ['CREDIT', 'TOPUP', 'ESCROW_RELEASE', 'REFERRAL_REWARD', 'REFUND', 'COMMISSION']
function dirOf(type: string) { return IN_TYPES.includes(type) ? 'in' : 'out' }
function humanize(type: string) { return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) }

const mappedTxns = computed(() =>
  txns.value.map((t) => ({
    id: t.id,
    kind: humanize(t.type),
    ref: t.reference?.slice(-10) || '—',
    date: new Date(t.createdAt).toLocaleString(),
    amount: Number(t.amount),
    dir: dirOf(t.type),
  })),
)

const filteredTxns = computed(() => {
  if (activeFilter.value === 'Income') return mappedTxns.value.filter((t) => t.dir === 'in')
  if (activeFilter.value === 'Expenses') return mappedTxns.value.filter((t) => t.dir === 'out')
  if (activeFilter.value === 'Payouts') return mappedTxns.value.filter((t) => t.kind.toLowerCase().includes('withdraw'))
  return mappedTxns.value
})

const thisMonth = computed(() => {
  const now = new Date()
  return mappedTxns.value
    .filter((t) => t.dir === 'in' && new Date(txns.value.find((x) => x.id === t.id)!.createdAt).getMonth() === now.getMonth())
    .reduce((s, t) => s + t.amount, 0)
})
const allTimeIn = computed(() => mappedTxns.value.filter((t) => t.dir === 'in').reduce((s, t) => s + t.amount, 0))
const withdrawn = computed(() => mappedTxns.value.filter((t) => t.kind.toLowerCase().includes('withdraw')).reduce((s, t) => s + t.amount, 0))

const kpis = computed(() => [
  { icon: 'dollar', tint: 'green', label: 'Available Balance', value: fmt.value(balance.value), delta: 'SELLER', up: true },
  { icon: 'arrowUp', tint: 'violet', label: 'Withdrawn', value: fmt.value(withdrawn.value), delta: 'total', up: true },
  { icon: 'gift', tint: 'teal', label: 'Referral Earnings', value: fmt.value(referralBalance.value), delta: 'rewards', up: true },
  { icon: 'dollar', tint: 'gold', label: 'Income (all time)', value: fmt.value(allTimeIn.value), delta: 'credited', up: true },
])

async function load() {
  loading.value = true
  try {
    wallets.value = (await walletService.getMyWallets()) || []
    if (sellerWallet.value?.id) {
      const res = await walletService.getTransactions(sellerWallet.value.id, { limit: 50 })
      txns.value = Array.isArray(res) ? res : res?.items || []
    }
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
onMounted(load)

/* ── Withdraw ──────────────────────────────────────────── */
const showWithdraw = ref(false)
const submitting = ref(false)
const wd = reactive({ amount: 0, method: 'BANK', accountName: '', accountNumber: '', bankName: '' })

async function submitWithdraw() {
  if (!wd.amount || wd.amount <= 0) return toast.error('Enter a valid amount')
  if (wd.amount > balance.value) return toast.error('Amount exceeds available balance')
  if (!wd.accountName || !wd.accountNumber) return toast.error('Account name and number are required')
  submitting.value = true
  try {
    await walletService.withdraw({
      amount: Number(wd.amount),
      currency: sellerWallet.value?.currency || 'GHS',
      method: wd.method,
      bankDetails: { accountName: wd.accountName, accountNumber: wd.accountNumber, bankName: wd.bankName },
    })
    toast.success('Withdrawal requested')
    showWithdraw.value = false
    Object.assign(wd, { amount: 0, accountName: '', accountNumber: '', bankName: '' })
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="view-anim">
    <div class="wv-header">
      <div>
        <h2 class="wv-title">Payments & Wallet</h2>
        <p class="wv-sub">Your store balance, earnings and transaction history</p>
      </div>
      <div class="center gap8">
        <button class="btn btn-ghost btn-sm" @click="load"><AppIcon name="refresh" :size="15" /> Refresh</button>
        <button class="btn btn-primary" @click="showWithdraw = true"><AppIcon name="arrowDown" :size="15" /> Withdraw</button>
      </div>
    </div>

    <div class="wv-top-grid">
      <div class="wv-balance-card">
        <div class="wv-bc-noise" aria-hidden="true" />
        <div class="wv-bc-orb wv-bc-orb1" aria-hidden="true" />
        <div class="wv-bc-orb wv-bc-orb2" aria-hidden="true" />
        <div class="wv-bc-inner">
          <div class="wv-bc-top">
            <div>
              <div class="wv-bc-lbl">Available Balance</div>
              <div class="wv-bc-amount">{{ fmt(balance) }}</div>
            </div>
            <div class="wv-bc-pill"><span class="wv-bc-dot" /> Store active</div>
          </div>
          <div class="wv-bc-stats">
            <div class="wv-bc-stat"><div class="wv-bc-stat-lbl">Referral</div><div class="wv-bc-stat-val">{{ fmt(referralBalance) }}</div></div>
            <div class="wv-bc-divider" />
            <div class="wv-bc-stat"><div class="wv-bc-stat-lbl">This month</div><div class="wv-bc-stat-val">{{ fmt(thisMonth) }}</div></div>
            <div class="wv-bc-divider" />
            <div class="wv-bc-stat"><div class="wv-bc-stat-lbl">All time</div><div class="wv-bc-stat-val">{{ fmt(allTimeIn) }}</div></div>
          </div>
          <div class="wv-bc-actions">
            <button class="wv-bc-btn" @click="showWithdraw = true">
              <div class="wv-bc-btn-ico"><AppIcon name="arrowDown" :size="17" /></div><span>Withdraw</span>
            </button>
            <button class="wv-bc-btn" @click="load">
              <div class="wv-bc-btn-ico"><AppIcon name="refresh" :size="17" /></div><span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      <div class="wv-kpi-grid">
        <div v-for="k in kpis" :key="k.label" class="wv-kpi-card">
          <div class="wv-kpi-top">
            <AppTile :icon="k.icon" :tint="k.tint" :size="38" :radius="11" />
            <span class="wv-kpi-delta" :style="{ color: '#15803d', background: '#dcfce7' }">{{ k.delta }}</span>
          </div>
          <div class="wv-kpi-value">{{ k.value }}</div>
          <div class="wv-kpi-label">{{ k.label }}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="wv-txn-head">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Transaction History</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">All money movement in your store account</p>
        </div>
        <div class="center gap8">
          <div class="wv-filter-tabs">
            <button v-for="f in filters" :key="f" :class="['wv-filter-btn', activeFilter === f ? 'on' : '']" @click="activeFilter = f">{{ f }}</button>
          </div>
        </div>
      </div>

      <div v-if="loading" style="padding:40px;text-align:center;color:var(--muted)">Loading…</div>

      <table v-else class="tbl">
        <thead>
          <tr><th>Transaction</th><th>Reference</th><th>Date & Time</th><th>Status</th><th class="right">Amount</th></tr>
        </thead>
        <tbody>
          <tr v-for="t in filteredTxns" :key="t.id">
            <td>
              <div class="prod-cell">
                <div class="wv-txn-ico" :style="{ background: t.dir === 'in' ? '#dcfce7' : '#fef2f2', color: t.dir === 'in' ? '#15803d' : 'var(--danger)' }">
                  <AppIcon :name="t.dir === 'in' ? 'arrowDown' : 'arrowUp'" :size="16" />
                </div>
                <div>
                  <div class="cell-strong" style="font-size:14px">{{ t.kind }}</div>
                  <div class="cell-mut" style="margin-top:1px">{{ t.dir === 'in' ? 'Credit' : 'Debit' }}</div>
                </div>
              </div>
            </td>
            <td><span class="wv-ref-pill">{{ t.ref }}</span></td>
            <td class="cell-mut">{{ t.date }}</td>
            <td><span class="badge no-dot" :style="{ background: t.dir === 'in' ? '#dcfce7' : '#f1f5f9', color: t.dir === 'in' ? '#15803d' : 'var(--muted)' }">{{ t.dir === 'in' ? 'Received' : 'Sent' }}</span></td>
            <td class="right"><span class="wv-amount" :style="{ color: t.dir === 'in' ? '#15803d' : 'var(--ink)' }">{{ t.dir === 'in' ? '+' : '−' }}{{ fmt(t.amount) }}</span></td>
          </tr>
        </tbody>
      </table>

      <div v-if="!loading && filteredTxns.length === 0" class="empty">
        <div class="empty-icon"><AppIcon name="receipt" :size="26" /></div>
        <h4>No transactions</h4>
        <p>No transactions match the selected filter.</p>
      </div>

      <div class="wv-txn-footer">
        <span class="cell-mut">Showing {{ filteredTxns.length }} transactions</span>
      </div>
    </div>

    <!-- Withdraw modal -->
    <div v-if="showWithdraw" class="modal-overlay" @click.self="showWithdraw = false">
      <div class="modal-box">
        <h3 style="margin:0 0 4px">Withdraw funds</h3>
        <p class="cell-mut" style="margin:0 0 16px">Available: <strong>{{ fmt(balance) }}</strong></p>
        <div class="form-group"><label>Amount</label><input v-model.number="wd.amount" type="number" min="0" class="form-input" placeholder="0.00" /></div>
        <div class="form-group">
          <label>Method</label>
          <select v-model="wd.method" class="form-input"><option value="BANK">Bank transfer</option><option value="MOMO">Mobile money</option></select>
        </div>
        <div class="form-group"><label>Account name</label><input v-model="wd.accountName" class="form-input" placeholder="Account holder" /></div>
        <div class="form-group"><label>Account number</label><input v-model="wd.accountNumber" class="form-input" placeholder="Account / phone number" /></div>
        <div class="form-group"><label>Bank / Provider</label><input v-model="wd.bankName" class="form-input" placeholder="e.g. GCB / MTN MoMo" /></div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-ghost" @click="showWithdraw = false">Cancel</button>
          <button class="btn btn-primary" :disabled="submitting" @click="submitWithdraw">{{ submitting ? 'Requesting…' : 'Request withdrawal' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wv-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: var(--gap); }
.wv-title { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
.wv-sub { font-size: 13.5px; color: var(--muted); margin: 0; }
.wv-top-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gap); margin-bottom: var(--gap); align-items: start; }
.wv-balance-card { background: linear-gradient(140deg, #071c0e 0%, #0a3d1a 30%, #0f5c2d 60%, #16A34A 100%); border-radius: var(--r-xl); padding: 0; overflow: hidden; position: relative; min-height: 280px; }
.wv-bc-noise { position: absolute; inset: 0; pointer-events: none; z-index: 0; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E"); }
.wv-bc-orb { position: absolute; border-radius: 50%; pointer-events: none; }
.wv-bc-orb1 { width: 300px; height: 300px; top: -100px; right: -60px; background: radial-gradient(circle, rgba(74,222,128,.18), transparent 70%); }
.wv-bc-orb2 { width: 200px; height: 200px; bottom: -60px; left: -40px; background: radial-gradient(circle, rgba(255,255,255,.06), transparent 70%); }
.wv-bc-inner { position: relative; z-index: 1; padding: 28px; }
.wv-bc-top { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; }
.wv-bc-lbl { font-size: 12px; color: rgba(255,255,255,.55); font-weight: 600; text-transform: uppercase; letter-spacing: .08em; margin-bottom: 8px; }
.wv-bc-amount { font-family: var(--font-head); font-size: 40px; font-weight: 900; color: #fff; letter-spacing: -.03em; line-height: 1; }
.wv-bc-pill { display: inline-flex; align-items: center; gap: 6px; background: rgba(74,222,128,.18); border: 1px solid rgba(74,222,128,.3); color: #4ade80; font-size: 12px; font-weight: 600; padding: 5px 12px; border-radius: 30px; }
.wv-bc-dot { width: 6px; height: 6px; border-radius: 50%; background: #4ade80; display: inline-block; animation: pulse 2s infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .4; } }
.wv-bc-stats { display: flex; align-items: center; gap: 0; margin-bottom: 28px; }
.wv-bc-stat { flex: 1; }
.wv-bc-stat-lbl { font-size: 11.5px; color: rgba(255,255,255,.45); margin-bottom: 4px; font-weight: 500; }
.wv-bc-stat-val { font-size: 15px; font-weight: 700; color: #fff; }
.wv-bc-divider { width: 1px; height: 36px; background: rgba(255,255,255,.12); margin: 0 16px; flex: 0 0 1px; }
.wv-bc-actions { display: grid; grid-template-columns: repeat(2,1fr); gap: 10px; }
.wv-bc-btn { display: flex; flex-direction: column; align-items: center; gap: 7px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12); border-radius: var(--r); padding: 12px 8px; cursor: pointer; color: rgba(255,255,255,.85); font-size: 11.5px; font-weight: 600; transition: all var(--t-fast); }
.wv-bc-btn:hover { background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.2); }
.wv-bc-btn-ico { width: 36px; height: 36px; border-radius: 10px; background: rgba(255,255,255,.12); display: grid; place-items: center; }
.wv-kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.wv-kpi-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 18px 20px; box-shadow: var(--shadow-sm); transition: all var(--t-base); }
.wv-kpi-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.wv-kpi-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.wv-kpi-delta { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 700; padding: 3px 8px; border-radius: 20px; }
.wv-kpi-value { font-family: var(--font-head); font-size: 24px; font-weight: 800; color: var(--ink); letter-spacing: -.02em; margin-bottom: 4px; }
.wv-kpi-label { font-size: 12.5px; color: var(--muted); font-weight: 500; }
.wv-txn-head { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding: var(--pad) var(--pad) 16px; }
.wv-filter-tabs { display: flex; padding: 3px; background: var(--surface-3); border: 1px solid var(--border); border-radius: 10px; gap: 2px; }
.wv-filter-btn { padding: 6px 13px; border-radius: 8px; border: none; background: none; font-weight: 600; font-size: 13px; color: var(--muted); cursor: pointer; transition: all var(--t-fast); }
.wv-filter-btn.on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-xs); }
.wv-txn-ico { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; flex: 0 0 38px; }
.wv-ref-pill { font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 12px; background: var(--surface-3); color: var(--muted); padding: 3px 8px; border-radius: 6px; }
.wv-amount { font-family: var(--font-head); font-size: 15px; font-weight: 800; }
.wv-txn-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px var(--pad); border-top: 1px solid var(--border-3); }
.modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.modal-box { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 460px; box-shadow: 0 20px 60px rgba(0,0,0,.25); max-height: 90vh; overflow:auto; }
.form-group { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.form-group label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
@media (max-width: 900px) { .wv-top-grid { grid-template-columns: 1fr; } }
</style>
