<script setup lang="ts">
import { ref, computed, inject, watch, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenBuyerAddMoneyKey } from '@/composables/buyerKeys'
import { useWalletStore } from '@/composables/useWalletStore'
import { walletService, type WalletData, type WalletTxn } from '@/services/wallet'
import api from '@/services/api'
import AppIcon from '@/components/AppIcon.vue'
import CopyButton from '@/components/CopyButton.vue'
import AppTile from '@/components/AppTile.vue'

const currency     = inject(CurrencyKey)!
const openAddMoney = inject(OpenBuyerAddMoneyKey)!
const walletStore  = useWalletStore()   // module singleton

// ─── Wallet state ─────────────────────────────────────────────────────────────
const wallets      = ref<WalletData[]>([])
const transactions = ref<WalletTxn[]>([])
const loading      = ref(true)
const txnLoading   = ref(false)

const currCode      = computed(() => currency.code.value)
const primaryWallet = computed(() =>
  wallets.value.find(w => w.type === 'CUSTOMER' && w.currency === currCode.value)
    ?? wallets.value.find(w => w.type === 'CUSTOMER')
)
const balance        = computed(() => Number(primaryWallet.value?.balance ?? 0))
const walletId       = computed(() => primaryWallet.value?.id ?? '')
const escrowWallet   = computed(() => wallets.value.find(w => w.type === 'ESCROW'   && w.currency === currCode.value))
const referralWallet = computed(() => wallets.value.find(w => w.type === 'REFERRAL' && w.currency === currCode.value))

// fmt is ComputedRef<FmtFn> — call fmt.value(n) in script, {{ fmt(n) }} in template
const fmt = computed(() => currency.fmt.value)

onMounted(async () => {
  try {
    wallets.value = await walletService.getMyWallets()
    // Only bootstrap walletStore if it hasn't been loaded yet (BuyerLayout does this too,
    // but may have failed due to timing). Never overwrite after a local deduction.
    if (!walletStore.loaded.value && primaryWallet.value) {
      walletStore.setBalance(Number(primaryWallet.value.balance))
    }
  } catch {
    // keep wallets empty — show zero balances
  } finally {
    loading.value = false
  }
})

const fetchTxns = async () => {
  if (!walletId.value) return
  txnLoading.value = true
  try {
    // getTransactions now returns WalletTxn[] directly (interceptor unwraps pagination)
    transactions.value = await walletService.getTransactions(walletId.value, { limit: 30 })
  } catch {
    transactions.value = []
  } finally {
    txnLoading.value = false
  }
}

watch(walletId, (id) => { if (id) fetchTxns() }, { immediate: true })

// ─── Transactions display ─────────────────────────────────────────────────────
const activeTab = ref('All')
const tabs      = ['All', 'Credits', 'Debits']

// Local wallet transactions from checkout deductions (frontend-only, no API)
const localAsTxns = computed<WalletTxn[]>(() =>
  walletStore.localTxns.value.map(t => ({
    id:            t.id,
    type:          t.type,
    amount:        t.amount,
    balanceBefore: t.balanceBefore,
    balanceAfter:  t.balanceAfter,
    reference:     t.reference,
    description:   t.description,
    createdAt:     t.createdAt,
  } as WalletTxn))
)

const liveTxns = computed<WalletTxn[]>(() => {
  const apiTxns: WalletTxn[] = transactions.value.length
    ? transactions.value
    : []

  // Prepend local transactions so checkout deductions appear immediately
  return [...localAsTxns.value, ...apiTxns]
})

const filtered = computed(() => {
  const all = liveTxns.value
  if (activeTab.value === 'Credits') return all.filter(t => isCredit(t))
  if (activeTab.value === 'Debits')  return all.filter(t => !isCredit(t))
  return all
})

function isCredit(t: WalletTxn) {
  return ['CREDIT', 'TOPUP', 'REFERRAL_REWARD', 'ESCROW_RELEASE', 'REFUND', 'ADJUSTMENT'].includes(t.type)
}

function fmtDate(d: string) {
  try {
    const dt = new Date(d)
    if (isNaN(dt.getTime())) return d
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  } catch { return d }
}

// ─── Send Money Modal ─────────────────────────────────────────────────────────
const showSend    = ref(false)
const sendStep    = ref<'form' | 'confirm' | 'done'>('form')
const sendLoading = ref(false)
const sendError   = ref('')
const sendRecipient = ref<{ id: string; firstName: string; lastName: string; phone?: string } | null>(null)

const sendForm = ref({ recipient: '', amount: '', note: '' })

async function lookupRecipient() {
  if (!sendForm.value.recipient.trim()) { sendError.value = 'Enter a phone number or email.'; return }
  sendError.value = ''
  sendLoading.value = true
  try {
    const { data } = await api.get('/auth/user/find', { params: { q: sendForm.value.recipient.trim() } })
    sendRecipient.value = data.data
    sendStep.value = 'confirm'
  } catch (e: any) {
    sendError.value = e?.response?.data?.message ?? 'User not found. Check the phone or email.'
  } finally {
    sendLoading.value = false
  }
}

async function confirmSend() {
  const amount = parseFloat(sendForm.value.amount)
  if (!amount || amount <= 0) { sendError.value = 'Enter a valid amount.'; return }
  if (!sendRecipient.value) return
  sendLoading.value = true
  sendError.value = ''
  try {
    await api.post('/wallets/transfer', {
      toUserId:      sendRecipient.value.id,
      toWalletType:  'CUSTOMER',
      amount,
      currency:      currCode.value,
      description:   sendForm.value.note || `Transfer from KINTA Wallet`,
    })
    sendStep.value = 'done'
    // Refresh wallet data and sync store (real backend debit confirmed)
    wallets.value = await walletService.getMyWallets()
    if (primaryWallet.value) walletStore.setBalance(Number(primaryWallet.value.balance))
    fetchTxns()
  } catch (e: any) {
    sendError.value = e?.response?.data?.message ?? 'Transfer failed. Please try again.'
  } finally {
    sendLoading.value = false
  }
}

function closeSend() {
  showSend.value = false
  sendStep.value = 'form'
  sendForm.value = { recipient: '', amount: '', note: '' }
  sendRecipient.value = null
  sendError.value = ''
}

// ─── Pay Bill Modal ───────────────────────────────────────────────────────────
const showPayBill  = ref(false)
const billLoading  = ref(false)
const billDone     = ref(false)
const billError    = ref('')

const BILL_TYPES = [
  { id: 'electricity', label: 'Electricity',  icon: 'flame',    hint: 'ECG, NEDCo' },
  { id: 'water',       label: 'Water',        icon: 'globe',    hint: 'GWCL, AVRL' },
  { id: 'dstv',        label: 'DStv / GOtv',  icon: 'receipt',  hint: 'Decoder No.' },
  { id: 'internet',    label: 'Internet',     icon: 'server',   hint: 'Account No.' },
  { id: 'airtime',     label: 'Airtime',      icon: 'whatsapp', hint: 'MTN, Voda, AT' },
]

const billForm = ref({ type: '', account: '', amount: '' })

function closePayBill() {
  showPayBill.value = false
  billDone.value = false
  billError.value = ''
  billForm.value = { type: '', account: '', amount: '' }
}

async function submitBill() {
  if (!billForm.value.type || !billForm.value.account || !parseFloat(billForm.value.amount)) {
    billError.value = 'Fill in all fields to continue.'; return
  }
  billLoading.value = true
  billError.value = ''
  try {
    // Bill payments coming soon — simulate success for now
    await new Promise(r => setTimeout(r, 1200))
    billDone.value = true
  } finally {
    billLoading.value = false
  }
}

// ─── Statement Modal ──────────────────────────────────────────────────────────
const showStatement  = ref(false)
const stmtMonth      = ref(new Date().toISOString().slice(0, 7)) // YYYY-MM

const stmtFiltered = computed(() => {
  if (!stmtMonth.value) return liveTxns.value
  const [year, month] = stmtMonth.value.split('-').map(Number)
  return liveTxns.value.filter(t => {
    const d = new Date(t.createdAt)
    return d.getFullYear() === year && d.getMonth() + 1 === month
  })
})

const stmtCredits = computed(() => stmtFiltered.value.filter(t => isCredit(t)).reduce((s, t) => s + Number(t.amount), 0))
const stmtDebits  = computed(() => stmtFiltered.value.filter(t => !isCredit(t)).reduce((s, t) => s + Number(t.amount), 0))

function printStatement() { window.print() }

// ─── Transaction detail modal ─────────────────────────────────────────────────
const selectedTxn = ref<WalletTxn | null>(null)
function openTxn(t: WalletTxn) { selectedTxn.value = t }
function closeTxn() { selectedTxn.value = null }

function fmtDateTime(d: string) {
  try {
    return new Date(d).toLocaleString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  } catch { return d }
}

// ─── Quick actions ────────────────────────────────────────────────────────────
const quickActions = [
  { icon: 'plus',     label: 'Add Money',  action: () => openAddMoney() },
  { icon: 'send',     label: 'Send',       action: () => { showSend.value = true } },
  { icon: 'receipt',  label: 'Pay Bill',   action: () => { showPayBill.value = true } },
  { icon: 'download', label: 'Statement',  action: () => { showStatement.value = true } },
]
</script>

<template>
  <div class="view-anim">

    <!-- ── Balance Card ────────────────────────────────────────────────────── -->
    <div class="bw-card">
      <div class="bw-card-bg" aria-hidden="true">
        <div class="bw-orb bw-orb1" />
        <div class="bw-orb bw-orb2" />
      </div>
      <div class="bw-card-inner">
        <div class="bw-card-top">
          <div>
            <div class="bw-lbl">KINTA Pay Balance</div>
            <div class="bw-amount">
              <span v-if="loading" class="bw-skeleton" style="width:160px;height:44px;border-radius:8px" />
              <template v-else>{{ fmt(walletStore.balance.value) }}</template>
            </div>
            <div class="bw-sub-amounts">
              <span class="bw-sub-item">
                <span class="bw-sub-lbl">In Escrow</span>
                <span class="bw-sub-val">{{ fmt(Number(escrowWallet?.balance ?? 0)) }}</span>
              </span>
              <span class="bw-sub-sep" />
              <span class="bw-sub-item">
                <span class="bw-sub-lbl">Referral</span>
                <span class="bw-sub-val">{{ fmt(Number(referralWallet?.balance ?? 0)) }}</span>
              </span>
            </div>
          </div>
          <div class="bw-card-badge"><AppIcon name="shield" :size="14" /> Escrow protected</div>
        </div>
        <div class="bw-actions">
          <button v-for="a in quickActions" :key="a.label" class="bw-action-btn" @click="a.action()">
            <div class="bw-action-ico"><AppIcon :name="a.icon" :size="18" /></div>
            <span>{{ a.label }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ── KPI row ─────────────────────────────────────────────────────────── -->
    <div class="bw-kpi-row">
      <div class="bw-kpi">
        <div class="bw-kpi-head"><AppTile icon="wallet" tint="teal" :size="36" :radius="10" /><span class="bw-kpi-delta">available</span></div>
        <div class="bw-kpi-val">{{ loading ? '—' : fmt(walletStore.balance.value) }}</div>
        <div class="bw-kpi-lbl">Wallet Balance</div>
      </div>
      <div class="bw-kpi">
        <div class="bw-kpi-head"><AppTile icon="shield" tint="green" :size="36" :radius="10" /><span class="bw-kpi-delta">held</span></div>
        <div class="bw-kpi-val">{{ fmt(Number(escrowWallet?.balance ?? 0)) }}</div>
        <div class="bw-kpi-lbl">In Escrow</div>
      </div>
      <div class="bw-kpi">
        <div class="bw-kpi-head"><AppTile icon="gift" tint="violet" :size="36" :radius="10" /><span class="bw-kpi-delta">earned</span></div>
        <div class="bw-kpi-val">{{ fmt(Number(referralWallet?.balance ?? 0)) }}</div>
        <div class="bw-kpi-lbl">Referral Rewards</div>
      </div>
      <div class="bw-kpi">
        <div class="bw-kpi-head"><AppTile icon="chartBar" tint="blue" :size="36" :radius="10" /><span class="bw-kpi-delta">{{ liveTxns.length }} txns</span></div>
        <div class="bw-kpi-val">{{ liveTxns.length }}</div>
        <div class="bw-kpi-lbl">Transactions</div>
      </div>
    </div>

    <!-- ── Transactions ────────────────────────────────────────────────────── -->
    <div class="card">
      <div class="bw-txn-header">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Transaction History</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">Your wallet activity</p>
        </div>
        <div class="center gap8">
          <div class="bw-tabs">
            <button v-for="t in tabs" :key="t" :class="['bw-tab', activeTab === t ? 'on' : '']" @click="activeTab = t">{{ t }}</button>
          </div>
        </div>
      </div>

      <div v-if="txnLoading" style="padding:20px 24px;display:flex;flex-direction:column;gap:14px">
        <div v-for="i in 5" :key="i" class="bw-txn-skeleton" />
      </div>

      <template v-else>
        <table v-if="filtered.length" class="tbl">
          <thead>
            <tr>
              <th>Transaction</th>
              <th>Reference</th>
              <th>Date</th>
              <th class="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in filtered" :key="t.id" class="txn-row" @click="openTxn(t)" style="cursor:pointer">
              <td>
                <div class="prod-cell">
                  <div class="bw-txn-ico" :style="{ background: isCredit(t) ? '#dcfce7' : '#fef2f2', color: isCredit(t) ? '#15803d' : 'var(--danger)' }">
                    <AppIcon :name="isCredit(t) ? 'arrowDown' : 'arrowUp'" :size="16" />
                  </div>
                  <div>
                    <div class="cell-strong">{{ t.description ?? t.type }}</div>
                    <div class="cell-mut" style="margin-top:1px">{{ isCredit(t) ? 'Credit' : 'Debit' }}</div>
                  </div>
                </div>
              </td>
              <td><span class="bw-ref">{{ t.reference ?? '—' }}</span></td>
              <td class="cell-mut">{{ fmtDate(t.createdAt) }}</td>
              <td class="right">
                <span style="font-family:var(--font-head);font-size:14px;font-weight:800" :style="{ color: isCredit(t) ? '#15803d' : 'var(--ink)' }">
                  {{ isCredit(t) ? '+' : '−' }}{{ fmt(Number(t.amount)) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-else class="empty">
          <div class="empty-icon"><AppIcon name="receipt" :size="26" /></div>
          <h4>No transactions</h4>
          <p>No {{ activeTab.toLowerCase() }} yet.</p>
        </div>
      </template>
    </div>

    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <!-- ── Send Money Modal ─────────────────────────────────────────────── -->
    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="showSend">
        <div class="modal-scrim" @click="closeSend" />
        <div class="modal-wrap">
          <div class="modal-card">

            <!-- Done state -->
            <template v-if="sendStep === 'done'">
              <div style="text-align:center;padding:16px 4px">
                <div class="bw-success-pop"><AppIcon name="check" :size="32" /></div>
                <h3 style="font-size:20px;margin-top:18px">Money sent!</h3>
                <p class="muted" style="font-size:13.5px;margin-top:8px;line-height:1.55">
                  {{ fmt(Number(sendForm.amount)) }} sent to {{ sendRecipient?.firstName }} {{ sendRecipient?.lastName }}.
                </p>
                <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:24px" @click="closeSend">Done</button>
              </div>
            </template>

            <!-- Confirm state -->
            <template v-else-if="sendStep === 'confirm'">
              <div class="between" style="margin-bottom:20px">
                <h3 style="font-size:17px;font-weight:700">Confirm Transfer</h3>
                <button class="icon-btn" @click="sendStep = 'form'"><AppIcon name="x" /></button>
              </div>
              <div class="bw-confirm-box">
                <div class="bw-confirm-row">
                  <span>Recipient</span>
                  <strong>{{ sendRecipient?.firstName }} {{ sendRecipient?.lastName }}</strong>
                </div>
                <div class="bw-confirm-row">
                  <span>Phone</span>
                  <strong>{{ sendRecipient?.phone ?? sendForm.recipient }}</strong>
                </div>
                <div class="bw-confirm-row">
                  <span>Amount</span>
                  <strong style="color:var(--accent);font-size:16px">{{ fmt(Number(sendForm.amount)) }}</strong>
                </div>
                <div v-if="sendForm.note" class="bw-confirm-row">
                  <span>Note</span>
                  <strong>{{ sendForm.note }}</strong>
                </div>
              </div>
              <div v-if="sendError" class="bw-modal-err"><AppIcon name="x" :size="13" /> {{ sendError }}</div>
              <div class="center gap10" style="margin-top:20px">
                <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="sendStep = 'form'">Back</button>
                <button class="btn btn-primary" style="flex:1;justify-content:center" :disabled="sendLoading" @click="confirmSend">
                  <span v-if="sendLoading" class="bw-spin" />
                  <AppIcon v-else name="send" :size="14" />
                  {{ sendLoading ? 'Sending…' : 'Confirm & Send' }}
                </button>
              </div>
            </template>

            <!-- Form state -->
            <template v-else>
              <div class="between" style="margin-bottom:20px">
                <div class="center gap12">
                  <AppTile icon="send" tint="green" :size="42" :radius="12" />
                  <div>
                    <h3 style="font-size:18px">Send Money</h3>
                    <div class="muted" style="font-size:12.5px">Transfer to another KINTA user</div>
                  </div>
                </div>
                <button class="icon-btn" @click="closeSend"><AppIcon name="x" /></button>
              </div>

              <div class="bw-modal-field">
                <label>Recipient phone or email</label>
                <input v-model="sendForm.recipient" placeholder="+233 24 000 0000 or email@example.com" @keyup.enter="lookupRecipient" />
              </div>
              <div class="bw-modal-field">
                <label>Amount ({{ currCode }})</label>
                <div class="bw-amount-field">
                  <span>{{ currency.symbol?.value ?? currCode }}</span>
                  <input v-model="sendForm.amount" inputmode="decimal" placeholder="0.00" @input="sendForm.amount = (sendForm.amount as string).replace(/[^0-9.]/g,'')" />
                </div>
              </div>
              <div class="bw-modal-field">
                <label>Note <span class="bw-opt">(optional)</span></label>
                <input v-model="sendForm.note" placeholder="e.g. For groceries" />
              </div>

              <div v-if="sendError" class="bw-modal-err"><AppIcon name="x" :size="13" /> {{ sendError }}</div>

              <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:20px" :disabled="sendLoading" @click="lookupRecipient">
                <span v-if="sendLoading" class="bw-spin" />
                <AppIcon v-else name="send" :size="14" />
                {{ sendLoading ? 'Looking up…' : 'Next' }}
              </button>
            </template>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <!-- ── Pay Bill Modal ───────────────────────────────────────────────── -->
    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="showPayBill">
        <div class="modal-scrim" @click="closePayBill" />
        <div class="modal-wrap">
          <div class="modal-card">

            <template v-if="billDone">
              <div style="text-align:center;padding:16px 4px">
                <div class="bw-success-pop"><AppIcon name="check" :size="32" /></div>
                <h3 style="font-size:20px;margin-top:18px">Bill paid!</h3>
                <p class="muted" style="font-size:13.5px;margin-top:8px;line-height:1.55">
                  Your {{ BILL_TYPES.find(b => b.id === billForm.type)?.label }} bill payment was submitted successfully.
                </p>
                <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:24px" @click="closePayBill">Done</button>
              </div>
            </template>

            <template v-else>
              <div class="between" style="margin-bottom:20px">
                <div class="center gap12">
                  <AppTile icon="receipt" tint="blue" :size="42" :radius="12" />
                  <div>
                    <h3 style="font-size:18px">Pay a Bill</h3>
                    <div class="muted" style="font-size:12.5px">Utilities, DStv, Airtime & more</div>
                  </div>
                </div>
                <button class="icon-btn" @click="closePayBill"><AppIcon name="x" /></button>
              </div>

              <!-- Bill type selector -->
              <div class="bw-bill-grid">
                <button
                  v-for="b in BILL_TYPES"
                  :key="b.id"
                  class="bw-bill-type"
                  :class="{ on: billForm.type === b.id }"
                  @click="billForm.type = b.id"
                >
                  <AppTile :icon="b.icon" :tint="billForm.type === b.id ? 'green' : 'slate'" :size="32" :radius="9" />
                  <div style="text-align:left">
                    <div style="font-size:13px;font-weight:600">{{ b.label }}</div>
                    <div style="font-size:11.5px;color:var(--muted)">{{ b.hint }}</div>
                  </div>
                </button>
              </div>

              <div class="bw-modal-field" style="margin-top:4px">
                <label>Account / Meter number</label>
                <input v-model="billForm.account" placeholder="Enter account number" />
              </div>
              <div class="bw-modal-field">
                <label>Amount ({{ currCode }})</label>
                <div class="bw-amount-field">
                  <span>{{ currency.symbol?.value ?? currCode }}</span>
                  <input v-model="billForm.amount" inputmode="decimal" placeholder="0.00" @input="billForm.amount = (billForm.amount as string).replace(/[^0-9.]/g,'')" />
                </div>
              </div>

              <div v-if="billError" class="bw-modal-err"><AppIcon name="x" :size="13" /> {{ billError }}</div>

              <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:20px" :disabled="billLoading" @click="submitBill">
                <span v-if="billLoading" class="bw-spin" />
                <AppIcon v-else name="receipt" :size="14" />
                {{ billLoading ? 'Processing…' : 'Pay Bill' }}
              </button>
            </template>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <!-- ── Statement Modal ──────────────────────────────────────────────── -->
    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="showStatement">
        <div class="modal-scrim" @click="showStatement = false" />
        <div class="modal-wrap bw-stmt-wrap">
          <div class="modal-card bw-stmt-card">

            <div class="between" style="margin-bottom:20px">
              <div>
                <h3 style="font-size:17px;font-weight:700">Account Statement</h3>
                <p class="muted" style="font-size:12.5px;margin:3px 0 0">Filter by month and download</p>
              </div>
              <div class="center gap10">
                <button class="btn btn-ghost btn-sm" @click="printStatement">
                  <AppIcon name="download" :size="14" /> Download
                </button>
                <button class="icon-btn" @click="showStatement = false"><AppIcon name="x" /></button>
              </div>
            </div>

            <!-- Month picker -->
            <div class="bw-modal-field" style="max-width:200px;margin-bottom:20px">
              <label>Month</label>
              <input v-model="stmtMonth" type="month" />
            </div>

            <!-- Summary row -->
            <div class="bw-stmt-summary">
              <div class="bw-stmt-sum-item green">
                <div class="bw-stmt-sum-lbl">Total Credits</div>
                <div class="bw-stmt-sum-val">+{{ fmt(stmtCredits) }}</div>
              </div>
              <div class="bw-stmt-sum-item red">
                <div class="bw-stmt-sum-lbl">Total Debits</div>
                <div class="bw-stmt-sum-val">−{{ fmt(stmtDebits) }}</div>
              </div>
              <div class="bw-stmt-sum-item">
                <div class="bw-stmt-sum-lbl">Net</div>
                <div class="bw-stmt-sum-val" :style="{ color: stmtCredits - stmtDebits >= 0 ? '#15803d' : 'var(--danger)' }">
                  {{ stmtCredits - stmtDebits >= 0 ? '+' : '−' }}{{ fmt(Math.abs(stmtCredits - stmtDebits)) }}
                </div>
              </div>
              <div class="bw-stmt-sum-item">
                <div class="bw-stmt-sum-lbl">Transactions</div>
                <div class="bw-stmt-sum-val">{{ stmtFiltered.length }}</div>
              </div>
            </div>

            <!-- Transaction list -->
            <div class="bw-stmt-list">
              <div v-if="stmtFiltered.length === 0" class="empty" style="padding:32px">
                <div class="empty-icon"><AppIcon name="receipt" :size="22" /></div>
                <h4 style="font-size:14px">No transactions this month</h4>
              </div>
              <div v-for="t in stmtFiltered" :key="t.id" class="bw-stmt-row">
                <div class="bw-txn-ico" style="width:34px;height:34px;border-radius:9px;flex:0 0 34px" :style="{ background: isCredit(t) ? '#dcfce7' : '#fef2f2', color: isCredit(t) ? '#15803d' : 'var(--danger)' }">
                  <AppIcon :name="isCredit(t) ? 'arrowDown' : 'arrowUp'" :size="14" />
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:13.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ t.description ?? t.type }}</div>
                  <div style="font-size:12px;color:var(--muted-2)">{{ fmtDate(t.createdAt) }} · {{ t.reference ?? '—' }}</div>
                </div>
                <div style="font-family:var(--font-head);font-size:14px;font-weight:800;white-space:nowrap" :style="{ color: isCredit(t) ? '#15803d' : 'var(--ink)' }">
                  {{ isCredit(t) ? '+' : '−' }}{{ fmt(Number(t.amount)) }}
                </div>
              </div>
            </div>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Transaction Detail Modal ─────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="selectedTxn">
        <div class="modal-scrim" @click="closeTxn" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:420px">

            <!-- Header -->
            <div class="between" style="margin-bottom:24px">
              <h3 style="font-size:17px;font-weight:800">Transaction Details</h3>
              <button class="icon-btn" @click="closeTxn"><AppIcon name="x" /></button>
            </div>

            <!-- Big amount icon -->
            <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-bottom:28px">
              <div
                class="bw-txn-ico"
                style="width:64px;height:64px;border-radius:18px"
                :style="{ background: isCredit(selectedTxn) ? '#dcfce7' : '#fef2f2', color: isCredit(selectedTxn) ? '#15803d' : 'var(--danger)' }"
              >
                <AppIcon :name="isCredit(selectedTxn) ? 'arrowDown' : 'arrowUp'" :size="28" />
              </div>
              <div style="font-family:var(--font-head);font-size:32px;font-weight:900;letter-spacing:-.02em"
                :style="{ color: isCredit(selectedTxn) ? '#15803d' : 'var(--ink)' }">
                {{ isCredit(selectedTxn) ? '+' : '−' }}{{ fmt(Number(selectedTxn.amount)) }}
              </div>
              <div style="font-size:13px;color:var(--muted);font-weight:500">
                {{ isCredit(selectedTxn) ? 'Credit' : 'Debit' }}
              </div>
            </div>

            <!-- Detail rows -->
            <div class="bw-txn-detail-list">
              <div class="bw-txn-detail-row">
                <span class="bw-txn-detail-lbl">Description</span>
                <span class="bw-txn-detail-val">{{ selectedTxn.description ?? selectedTxn.type }}</span>
              </div>
              <div class="bw-txn-detail-row">
                <span class="bw-txn-detail-lbl">Reference</span>
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="bw-ref" style="font-size:12px">{{ selectedTxn.reference ?? '—' }}</span>
                  <CopyButton
                    v-if="selectedTxn.reference"
                    :text="selectedTxn.reference"
                    icon-only
                    label="Copy reference"
                  />
                </div>
              </div>
              <div class="bw-txn-detail-row">
                <span class="bw-txn-detail-lbl">Date & Time</span>
                <span class="bw-txn-detail-val">{{ fmtDateTime(selectedTxn.createdAt) }}</span>
              </div>
              <div v-if="selectedTxn.balanceBefore != null" class="bw-txn-detail-row">
                <span class="bw-txn-detail-lbl">Balance Before</span>
                <span class="bw-txn-detail-val">{{ fmt(Number(selectedTxn.balanceBefore)) }}</span>
              </div>
              <div v-if="selectedTxn.balanceAfter != null" class="bw-txn-detail-row">
                <span class="bw-txn-detail-lbl">Balance After</span>
                <span class="bw-txn-detail-val" style="font-weight:700;color:var(--ink)">{{ fmt(Number(selectedTxn.balanceAfter)) }}</span>
              </div>
              <div class="bw-txn-detail-row">
                <span class="bw-txn-detail-lbl">Status</span>
                <span style="display:inline-flex;align-items:center;gap:5px;background:#dcfce7;color:#15803d;font-size:12px;font-weight:700;padding:3px 10px;border-radius:8px">
                  <AppIcon name="check" :size="11" /> Completed
                </span>
              </div>
            </div>

            <button class="btn btn-ghost" style="width:100%;justify-content:center;margin-top:20px" @click="closeTxn">Close</button>
          </div>
        </div>
      </template>
    </Teleport>

  </div>
</template>

<style scoped>
/* ── Balance card ──────────────────────────────────────────────────────────── */
.bw-card {
  position: relative; overflow: hidden; border-radius: var(--r-xl);
  background: linear-gradient(140deg, #0a1628 0%, #0f2d4f 40%, #0a3d1a 75%, #16A34A 100%);
  margin-bottom: var(--gap);
}
.bw-card-bg { position: absolute; inset: 0; pointer-events: none; }
.bw-orb { position: absolute; border-radius: 50%; }
.bw-orb1 { width:300px;height:300px;top:-80px;right:-60px;background:radial-gradient(circle,rgba(74,222,128,.2),transparent 70%); }
.bw-orb2 { width:200px;height:200px;bottom:-60px;left:20%;background:radial-gradient(circle,rgba(59,130,246,.12),transparent 70%); }
.bw-card-inner { position: relative; z-index: 1; padding: 28px 32px; }
.bw-card-top { display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:28px; }
.bw-lbl { font-size:12px;color:rgba(255,255,255,.5);font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px; }
.bw-amount { font-family:var(--font-head);font-size:44px;font-weight:900;color:#fff;letter-spacing:-.03em;line-height:1;margin-bottom:16px;min-height:44px; }
.bw-sub-amounts { display:flex;align-items:center; }
.bw-sub-item { display:flex;flex-direction:column;gap:2px; }
.bw-sub-lbl { font-size:11px;color:rgba(255,255,255,.45);font-weight:500; }
.bw-sub-val { font-size:14px;font-weight:700;color:rgba(255,255,255,.85); }
.bw-sub-sep { width:1px;height:32px;background:rgba(255,255,255,.12);margin:0 18px; }
.bw-card-badge { display:inline-flex;align-items:center;gap:6px;background:rgba(74,222,128,.14);border:1px solid rgba(74,222,128,.25);color:#4ade80;font-size:12px;font-weight:600;padding:6px 14px;border-radius:30px; }
.bw-actions { display:grid;grid-template-columns:repeat(4,1fr);gap:12px; }
.bw-action-btn { display:flex;flex-direction:column;align-items:center;gap:7px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);border-radius:var(--r);padding:14px 8px;cursor:pointer;color:rgba(255,255,255,.85);font-size:12px;font-weight:600;transition:all var(--t-fast); }
.bw-action-btn:hover { background:rgba(255,255,255,.15); }
.bw-action-ico { width:38px;height:38px;border-radius:11px;background:rgba(255,255,255,.12);display:grid;place-items:center; }

/* ── KPI row ───────────────────────────────────────────────────────────────── */
.bw-kpi-row { display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:var(--gap); }
.bw-kpi { background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:18px 20px;box-shadow:var(--shadow-sm);transition:all var(--t-base); }
.bw-kpi:hover { transform:translateY(-2px);box-shadow:var(--shadow-md); }
.bw-kpi-head { display:flex;align-items:center;justify-content:space-between;margin-bottom:12px; }
.bw-kpi-delta { font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:20px;color:#15803d;background:#dcfce7; }
.bw-kpi-val { font-family:var(--font-head);font-size:22px;font-weight:800;color:var(--ink);letter-spacing:-.02em;margin-bottom:3px; }
.bw-kpi-lbl { font-size:12.5px;color:var(--muted); }

/* ── Txn section ───────────────────────────────────────────────────────────── */
.bw-txn-header { display:flex;align-items:flex-start;justify-content:space-between;padding:var(--pad) var(--pad) 16px;gap:16px;flex-wrap:wrap; }
.bw-tabs { display:flex;padding:3px;background:var(--surface-3);border:1px solid var(--border);border-radius:10px;gap:2px; }
.bw-tab { padding:6px 13px;border-radius:8px;border:none;background:none;font-weight:600;font-size:13px;color:var(--muted);cursor:pointer;transition:all var(--t-fast); }
.bw-tab.on { background:var(--surface);color:var(--ink);box-shadow:var(--shadow-xs); }
.bw-txn-ico { width:38px;height:38px;border-radius:11px;display:grid;place-items:center;flex:0 0 38px; }
.bw-ref { font-family:ui-monospace,'SF Mono',Menlo,monospace;font-size:12px;background:var(--surface-3);color:var(--muted);padding:3px 8px;border-radius:6px; }
.bw-txn-skeleton { height:52px;border-radius:10px;background:linear-gradient(90deg,var(--surface-2) 25%,var(--surface-3) 50%,var(--surface-2) 75%);background-size:200% 100%;animation:shimmer 1.4s infinite; }
.bw-skeleton { display:block;background:linear-gradient(90deg,rgba(255,255,255,.08) 25%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.08) 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
@keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }

/* ── Modals shared ─────────────────────────────────────────────────────────── */
.bw-modal-field { display:flex;flex-direction:column;gap:6px;margin-bottom:14px; }
.bw-modal-field label { font-size:13px;font-weight:600;color:var(--ink-2); }
.bw-modal-field input,
.bw-modal-field select { height:42px;border:1.5px solid var(--border);border-radius:10px;padding:0 14px;font-size:14px;color:var(--ink);background:var(--bg);font-family:inherit;outline:none;transition:border-color var(--t-fast),box-shadow var(--t-fast); }
.bw-modal-field input:focus { border-color:var(--accent);box-shadow:var(--shadow-focus); }
.bw-modal-field input::placeholder { color:var(--muted-2); }
.bw-opt { color:var(--muted-2);font-weight:400;font-size:12px; }

.bw-amount-field { display:flex;align-items:center;border:1.5px solid var(--border);border-radius:10px;overflow:hidden;background:var(--bg);transition:border-color var(--t-fast); }
.bw-amount-field:focus-within { border-color:var(--accent); }
.bw-amount-field > span { padding:0 12px 0 14px;font-size:15px;font-weight:700;color:var(--accent);white-space:nowrap; }
.bw-amount-field input { flex:1;height:42px;border:none;background:transparent;font-size:17px;font-weight:700;color:var(--ink);padding:0;outline:none;font-family:var(--font-head); }

.bw-modal-err { display:flex;align-items:center;gap:7px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:13px;padding:10px 14px;border-radius:10px;margin-top:4px; }

.bw-spin { width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:spin .6s linear infinite;flex:0 0 14px; }
@keyframes spin { to{transform:rotate(360deg)} }

.bw-success-pop { width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#16a34a);display:grid;place-items:center;color:#fff;margin:0 auto; }

/* ── Send confirm ──────────────────────────────────────────────────────────── */
.bw-confirm-box { background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:16px; }
.bw-confirm-row { display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-3);font-size:14px; }
.bw-confirm-row:last-child { border-bottom:none; }
.bw-confirm-row span { color:var(--muted); }

/* ── Pay Bill ──────────────────────────────────────────────────────────────── */
.bw-bill-grid { display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px; }
.bw-bill-type { display:flex;align-items:center;gap:10px;padding:11px 14px;border:1.5px solid var(--border);border-radius:12px;background:var(--surface);cursor:pointer;text-align:left;transition:all var(--t-fast); }
.bw-bill-type:hover { border-color:var(--accent);background:var(--green-50); }
.bw-bill-type.on { border-color:var(--accent);background:var(--green-50);box-shadow:0 0 0 3px rgba(22,163,74,.12); }

/* ── Statement ─────────────────────────────────────────────────────────────── */
.bw-stmt-wrap .modal-card { max-width:540px; }
.bw-stmt-card { max-height:86vh;overflow:hidden;display:flex;flex-direction:column; }
.bw-stmt-summary { display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px; }
.bw-stmt-sum-item { background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px; }
.bw-stmt-sum-item.green { background:#f0fdf4;border-color:#bbf7d0; }
.bw-stmt-sum-item.red   { background:#fef2f2;border-color:#fecaca; }
.bw-stmt-sum-lbl { font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px; }
.bw-stmt-sum-val { font-family:var(--font-head);font-size:16px;font-weight:800;color:var(--ink); }
.bw-stmt-list { flex:1;overflow-y:auto;border:1px solid var(--border);border-radius:12px; }
.bw-stmt-row { display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border-3); }
.bw-stmt-row:last-child { border-bottom:none; }

@media (max-width:760px) {
  .bw-kpi-row { grid-template-columns:1fr 1fr; }
  .bw-amount { font-size:34px; }
  .bw-card-inner { padding:20px; }
  .bw-bill-grid { grid-template-columns:1fr; }
  .bw-stmt-summary { grid-template-columns:1fr 1fr; }
}

@media print {
  .bw-stmt-card { max-height:none;overflow:visible; }
}
/* ── Transaction row hover ───────────────────────────────────────────────────── */
.txn-row:hover td { background: var(--surface-2); }
.txn-row:hover td:first-child { border-radius: var(--r) 0 0 var(--r); }
.txn-row:hover td:last-child  { border-radius: 0 var(--r) var(--r) 0; }

/* ── Transaction detail modal ────────────────────────────────────────────────── */
.bw-txn-detail-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  overflow: hidden;
}
.bw-txn-detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 18px;
  border-bottom: 1px solid var(--border);
  gap: 12px;
}
.bw-txn-detail-row:last-child { border-bottom: none; }
.bw-txn-detail-lbl { font-size: 13px; color: var(--muted); font-weight: 500; flex: 0 0 auto; }
.bw-txn-detail-val { font-size: 13.5px; color: var(--ink); font-weight: 600; text-align: right; }
</style>
