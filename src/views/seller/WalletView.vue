<script setup lang="ts">
import { ref, computed, inject, watch, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { OpenAddMoneyKey } from '@/composables/useLayout'
import { walletService, type WalletData, type WalletTxn } from '@/services/wallet'
import api from '@/services/api'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'
import CopyButton from '@/components/CopyButton.vue'

const currency     = inject(CurrencyKey)!
const openAddMoney = inject(OpenAddMoneyKey)!
const fmt          = computed(() => currency.fmt.value)
const currCode     = computed(() => currency.code.value)

// ─── Wallet state ────────────────────────────────────────────────────────────
const wallets      = ref<WalletData[]>([])
const transactions = ref<WalletTxn[]>([])
const loading      = ref(true)
const txnLoading   = ref(false)

const sellerWallet = computed(() =>
  wallets.value.find(w => w.type === 'SELLER' && w.currency === currCode.value)
    ?? wallets.value.find(w => w.type === 'SELLER')
)
const balance  = computed(() => Number(sellerWallet.value?.balance ?? 0))
const walletId = computed(() => sellerWallet.value?.id ?? '')

onMounted(async () => {
  try {
    wallets.value = await walletService.getMyWallets()
  } catch {
    // keep empty — show zero balances
  } finally {
    loading.value = false
  }
})

const fetchTxns = async () => {
  if (!walletId.value) return
  txnLoading.value = true
  try {
    transactions.value = await walletService.getTransactions(walletId.value, { limit: 50 })
  } catch {
    transactions.value = []
  } finally {
    txnLoading.value = false
  }
}

watch(walletId, (id) => { if (id) fetchTxns() }, { immediate: true })

// ─── Transaction helpers ─────────────────────────────────────────────────────
const activeFilter = ref('All')
const filters      = ['All', 'Income', 'Expenses', 'Payouts']

function isCredit(t: WalletTxn) {
  return ['CREDIT', 'TOPUP', 'REFERRAL_REWARD', 'ESCROW_RELEASE', 'REFUND', 'ADJUSTMENT'].includes(t.type)
}

const filteredTxns = computed(() => {
  const all = transactions.value
  if (activeFilter.value === 'Income')   return all.filter(t => isCredit(t))
  if (activeFilter.value === 'Expenses') return all.filter(t => !isCredit(t) && t.type !== 'WITHDRAWAL')
  if (activeFilter.value === 'Payouts')  return all.filter(t => t.type === 'WITHDRAWAL')
  return all
})

function fmtDate(d: string) {
  try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) } catch { return d }
}
function fmtDateTime(d: string) {
  try {
    return new Date(d).toLocaleString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch { return d }
}

// ─── KPIs ───────────────────────────────────────────────────────────────────
const now            = new Date()
const totalEarnings  = computed(() => transactions.value.filter(t => isCredit(t)).reduce((s, t) => s + Number(t.amount), 0))
const thisMonthEarn  = computed(() =>
  transactions.value
    .filter(t => isCredit(t) && new Date(t.createdAt).getMonth() === now.getMonth() && new Date(t.createdAt).getFullYear() === now.getFullYear())
    .reduce((s, t) => s + Number(t.amount), 0)
)
const totalWithdrawn = computed(() => transactions.value.filter(t => t.type === 'WITHDRAWAL').reduce((s, t) => s + Number(t.amount), 0))
const pendingPayout  = computed(() => 0) // placeholder — real pending comes from withdrawal records

const kpis = computed(() => [
  { icon: 'dollar',   tint: 'green',  label: 'Total Earnings',    value: fmt.value(totalEarnings.value) },
  { icon: 'clock',    tint: 'gold',   label: 'Pending Payout',    value: fmt.value(pendingPayout.value) },
  { icon: 'arrowUp',  tint: 'violet', label: 'Withdrawn (all)',   value: fmt.value(totalWithdrawn.value) },
  { icon: 'receipt',  tint: 'teal',   label: 'This Month',        value: fmt.value(thisMonthEarn.value)  },
])

// ─── Withdraw modal ──────────────────────────────────────────────────────────
const showWithdraw = ref(false)
const wdStep       = ref<'form' | 'done'>('form')
const wdLoading    = ref(false)
const wdError      = ref('')
const wdForm       = ref({ amount: '', method: 'MOMO', accountNumber: '', bankName: '' })

async function submitWithdraw() {
  const amount = parseFloat(wdForm.value.amount)
  if (!amount || amount <= 0)  { wdError.value = 'Enter a valid amount.'; return }
  if (amount > balance.value)   { wdError.value = 'Amount exceeds your available balance.'; return }
  wdLoading.value = true
  wdError.value   = ''
  try {
    await walletService.initWithdrawal({
      amount,
      method: wdForm.value.method,
      bankDetails: { accountNumber: wdForm.value.accountNumber, bankName: wdForm.value.bankName },
    })
    wdStep.value  = 'done'
    wallets.value = await walletService.getMyWallets()
    fetchTxns()
  } catch (e: any) {
    wdError.value = e?.response?.data?.message ?? 'Withdrawal failed. Please try again.'
  } finally {
    wdLoading.value = false
  }
}

function closeWithdraw() {
  showWithdraw.value = false
  wdStep.value       = 'form'
  wdForm.value       = { amount: '', method: 'MOMO', accountNumber: '', bankName: '' }
  wdError.value      = ''
}

// ─── Send modal ──────────────────────────────────────────────────────────────
const showSend      = ref(false)
const sendStep      = ref<'form' | 'confirm' | 'done'>('form')
const sendLoading   = ref(false)
const sendError     = ref('')
const sendRecipient = ref<{ id: string; firstName: string; lastName: string; phone?: string } | null>(null)
const sendForm      = ref({ recipient: '', amount: '', note: '' })

async function lookupRecipient() {
  if (!sendForm.value.recipient.trim()) { sendError.value = 'Enter a phone number or email.'; return }
  sendError.value   = ''
  sendLoading.value = true
  try {
    const { data } = await api.get('/auth/user/find', { params: { q: sendForm.value.recipient.trim() } })
    sendRecipient.value = data.data
    sendStep.value      = 'confirm'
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
  sendError.value   = ''
  try {
    await api.post('/wallets/send', {
      toUserId:     sendRecipient.value.id,
      toWalletType: 'CUSTOMER',
      amount,
      currency:     currCode.value,
      description:  sendForm.value.note || 'Transfer from KINTA Store Wallet',
    })
    sendStep.value = 'done'
    wallets.value  = await walletService.getMyWallets()
    fetchTxns()
  } catch (e: any) {
    sendError.value = e?.response?.data?.message ?? 'Transfer failed. Please try again.'
  } finally {
    sendLoading.value = false
  }
}

function closeSend() {
  showSend.value      = false
  sendStep.value      = 'form'
  sendForm.value      = { recipient: '', amount: '', note: '' }
  sendRecipient.value = null
  sendError.value     = ''
}

// ─── Statement modal ─────────────────────────────────────────────────────────
const showStatement = ref(false)
const stmtMonth     = ref(new Date().toISOString().slice(0, 7))

const stmtFiltered = computed(() => {
  if (!stmtMonth.value) return transactions.value
  const [year, month] = stmtMonth.value.split('-').map(Number)
  return transactions.value.filter(t => {
    const d = new Date(t.createdAt)
    return d.getFullYear() === year && d.getMonth() + 1 === month
  })
})

const stmtCredits = computed(() => stmtFiltered.value.filter(t => isCredit(t)).reduce((s, t) => s + Number(t.amount), 0))
const stmtDebits  = computed(() => stmtFiltered.value.filter(t => !isCredit(t)).reduce((s, t) => s + Number(t.amount), 0))
function printStatement() { window.print() }

// ─── Transaction detail ──────────────────────────────────────────────────────
const selectedTxn = ref<WalletTxn | null>(null)
function openTxn(t: WalletTxn) { selectedTxn.value = t }
function closeTxn() { selectedTxn.value = null }
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="wv-header">
      <div>
        <h2 class="wv-title">Payments & Wallet</h2>
        <p class="wv-sub">Your store balance, earnings and transaction history</p>
      </div>
      <div class="center gap8">
        <button class="btn btn-ghost btn-sm" @click="showStatement = true">
          <AppIcon name="download" :size="15" /> Statement
        </button>
        <button class="btn btn-primary" @click="openAddMoney()">
          <AppIcon name="plus" :size="15" /> Add Money
        </button>
      </div>
    </div>

    <!-- Balance + KPIs -->
    <div class="wv-top-grid">

      <!-- Balance card -->
      <div class="wv-balance-card">
        <div class="wv-bc-noise" aria-hidden="true" />
        <div class="wv-bc-orb wv-bc-orb1" aria-hidden="true" />
        <div class="wv-bc-orb wv-bc-orb2" aria-hidden="true" />

        <div class="wv-bc-inner">
          <div class="wv-bc-top">
            <div>
              <div class="wv-bc-lbl">Available Balance</div>
              <div class="wv-bc-amount">
                <span v-if="loading" class="wv-skeleton" style="width:160px;height:40px;border-radius:8px" />
                <template v-else>{{ fmt(balance) }}</template>
              </div>
            </div>
            <div class="wv-bc-pill">
              <span class="wv-bc-dot" />
              Store active
            </div>
          </div>

          <div class="wv-bc-actions">
            <button class="wv-bc-btn" @click="openAddMoney()">
              <div class="wv-bc-btn-ico"><AppIcon name="plus" :size="17" /></div>
              <span>Add Money</span>
            </button>
            <button class="wv-bc-btn" @click="showWithdraw = true">
              <div class="wv-bc-btn-ico"><AppIcon name="arrowDown" :size="17" /></div>
              <span>Withdraw</span>
            </button>
            <button class="wv-bc-btn" @click="showSend = true">
              <div class="wv-bc-btn-ico"><AppIcon name="send" :size="17" /></div>
              <span>Send</span>
            </button>
            <button class="wv-bc-btn" @click="showStatement = true">
              <div class="wv-bc-btn-ico"><AppIcon name="receipt" :size="17" /></div>
              <span>Statement</span>
            </button>
          </div>
        </div>
      </div>

      <!-- KPI tiles -->
      <div class="wv-kpi-grid">
        <div v-for="k in kpis" :key="k.label" class="wv-kpi-card">
          <div class="wv-kpi-top">
            <AppTile :icon="k.icon" :tint="k.tint" :size="38" :radius="11" />
          </div>
          <div class="wv-kpi-value">
            <span v-if="loading" class="wv-skel-line" />
            <template v-else>{{ k.value }}</template>
          </div>
          <div class="wv-kpi-label">{{ k.label }}</div>
        </div>
      </div>
    </div>

    <!-- Transactions -->
    <div class="card">
      <div class="wv-txn-head">
        <div>
          <h3 style="font-size:16px;font-weight:700;margin:0">Transaction History</h3>
          <p style="font-size:12.5px;color:var(--muted);margin:3px 0 0">All money movement in your store account</p>
        </div>
        <div class="center gap8">
          <div class="wv-filter-tabs">
            <button
              v-for="f in filters"
              :key="f"
              :class="['wv-filter-btn', activeFilter === f ? 'on' : '']"
              @click="activeFilter = f"
            >{{ f }}</button>
          </div>
        </div>
      </div>

      <div v-if="txnLoading" style="padding:20px 24px;display:flex;flex-direction:column;gap:14px">
        <div v-for="i in 5" :key="i" class="wv-txn-skeleton" />
      </div>

      <template v-else>
        <table v-if="filteredTxns.length" class="tbl">
          <thead>
            <tr>
              <th>Transaction</th>
              <th>Reference</th>
              <th>Date & Time</th>
              <th>Status</th>
              <th class="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in filteredTxns" :key="t.id" class="txn-row" style="cursor:pointer" @click="openTxn(t)">
              <td>
                <div class="prod-cell">
                  <div class="wv-txn-ico" :style="{ background: isCredit(t) ? '#dcfce7' : '#fef2f2', color: isCredit(t) ? '#15803d' : 'var(--danger)' }">
                    <AppIcon :name="isCredit(t) ? 'arrowDown' : 'arrowUp'" :size="16" />
                  </div>
                  <div>
                    <div class="cell-strong" style="font-size:14px">{{ t.description ?? t.type }}</div>
                    <div class="cell-mut" style="margin-top:1px">{{ isCredit(t) ? 'Credit' : 'Debit' }}</div>
                  </div>
                </div>
              </td>
              <td><span class="wv-ref-pill">{{ t.reference ?? '—' }}</span></td>
              <td class="cell-mut">{{ fmtDate(t.createdAt) }}</td>
              <td>
                <span class="badge no-dot" :style="{ background: isCredit(t) ? '#dcfce7' : '#f1f5f9', color: isCredit(t) ? '#15803d' : 'var(--muted)' }">
                  {{ isCredit(t) ? 'Received' : 'Sent' }}
                </span>
              </td>
              <td class="right">
                <span class="wv-amount" :style="{ color: isCredit(t) ? '#15803d' : 'var(--ink)' }">
                  {{ isCredit(t) ? '+' : '−' }}{{ fmt(Number(t.amount)) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-else class="empty">
          <div class="empty-icon"><AppIcon name="receipt" :size="26" /></div>
          <h4>No transactions</h4>
          <p>No {{ activeFilter.toLowerCase() }} transactions yet.</p>
        </div>
      </template>

      <div class="wv-txn-footer">
        <span class="cell-mut">Showing {{ filteredTxns.length }} transaction{{ filteredTxns.length !== 1 ? 's' : '' }}</span>
      </div>
    </div>

    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <!-- Withdraw Modal                                                          -->
    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="showWithdraw">
        <div class="modal-scrim" @click="closeWithdraw" />
        <div class="modal-wrap">
          <div class="modal-card">

            <template v-if="wdStep === 'done'">
              <div style="text-align:center;padding:16px 4px">
                <div class="wv-success-pop"><AppIcon name="check" :size="32" /></div>
                <h3 style="font-size:20px;margin-top:18px">Withdrawal requested!</h3>
                <p class="muted" style="font-size:13.5px;margin-top:8px;line-height:1.55">
                  Your withdrawal of {{ fmt(parseFloat(wdForm.amount) || 0) }} has been queued. It will be processed within 1–3 business days.
                </p>
                <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:24px" @click="closeWithdraw">Done</button>
              </div>
            </template>

            <template v-else>
              <div class="between" style="margin-bottom:20px">
                <div class="center gap12">
                  <AppTile icon="arrowDown" tint="violet" :size="42" :radius="12" />
                  <div>
                    <h3 style="font-size:18px">Withdraw Funds</h3>
                    <div class="muted" style="font-size:12.5px">Cash out to bank or mobile money</div>
                  </div>
                </div>
                <button class="icon-btn" @click="closeWithdraw"><AppIcon name="x" /></button>
              </div>

              <div class="wv-modal-field">
                <label>Amount ({{ currCode }})</label>
                <div class="wv-amount-field">
                  <span>{{ currency.symbol?.value ?? currCode }}</span>
                  <input v-model="wdForm.amount" inputmode="decimal" placeholder="0.00" @input="wdForm.amount = (wdForm.amount as string).replace(/[^0-9.]/g,'')" />
                </div>
                <div class="wv-bal-hint">Available: {{ fmt(balance) }}</div>
              </div>

              <div class="wv-modal-field">
                <label>Withdrawal method</label>
                <div class="wv-method-row">
                  <button :class="['wv-method-btn', wdForm.method === 'MOMO' ? 'on' : '']" @click="wdForm.method = 'MOMO'">
                    <AppIcon name="whatsapp" :size="16" /> Mobile Money
                  </button>
                  <button :class="['wv-method-btn', wdForm.method === 'BANK' ? 'on' : '']" @click="wdForm.method = 'BANK'">
                    <AppIcon name="dollar" :size="16" /> Bank Transfer
                  </button>
                </div>
              </div>

              <div class="wv-modal-field">
                <label>{{ wdForm.method === 'MOMO' ? 'Mobile Money number' : 'Account number' }}</label>
                <input v-model="wdForm.accountNumber" :placeholder="wdForm.method === 'MOMO' ? '+233 24 000 0000' : '0012345678'" />
              </div>

              <div class="wv-modal-field">
                <label>{{ wdForm.method === 'MOMO' ? 'Network' : 'Bank name' }}</label>
                <input v-model="wdForm.bankName" :placeholder="wdForm.method === 'MOMO' ? 'MTN / Vodafone / AirtelTigo' : 'e.g. GCB Bank'" />
              </div>

              <div v-if="wdError" class="wv-modal-err"><AppIcon name="x" :size="13" /> {{ wdError }}</div>

              <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:20px" :disabled="wdLoading" @click="submitWithdraw">
                <span v-if="wdLoading" class="wv-spin" />
                <AppIcon v-else name="arrowDown" :size="14" />
                {{ wdLoading ? 'Processing…' : 'Request Withdrawal' }}
              </button>
            </template>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <!-- Send Modal                                                              -->
    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="showSend">
        <div class="modal-scrim" @click="closeSend" />
        <div class="modal-wrap">
          <div class="modal-card">

            <template v-if="sendStep === 'done'">
              <div style="text-align:center;padding:16px 4px">
                <div class="wv-success-pop"><AppIcon name="check" :size="32" /></div>
                <h3 style="font-size:20px;margin-top:18px">Money sent!</h3>
                <p class="muted" style="font-size:13.5px;margin-top:8px;line-height:1.55">
                  {{ fmt(parseFloat(sendForm.amount) || 0) }} sent to {{ sendRecipient?.firstName }} {{ sendRecipient?.lastName }}.
                </p>
                <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:24px" @click="closeSend">Done</button>
              </div>
            </template>

            <template v-else-if="sendStep === 'confirm'">
              <div class="between" style="margin-bottom:20px">
                <h3 style="font-size:17px;font-weight:700">Confirm Transfer</h3>
                <button class="icon-btn" @click="sendStep = 'form'"><AppIcon name="x" /></button>
              </div>
              <div class="wv-confirm-box">
                <div class="wv-confirm-row"><span>Recipient</span><strong>{{ sendRecipient?.firstName }} {{ sendRecipient?.lastName }}</strong></div>
                <div class="wv-confirm-row"><span>Phone</span><strong>{{ sendRecipient?.phone ?? sendForm.recipient }}</strong></div>
                <div class="wv-confirm-row"><span>Amount</span><strong style="color:var(--accent);font-size:16px">{{ fmt(parseFloat(sendForm.amount) || 0) }}</strong></div>
                <div v-if="sendForm.note" class="wv-confirm-row"><span>Note</span><strong>{{ sendForm.note }}</strong></div>
              </div>
              <div v-if="sendError" class="wv-modal-err"><AppIcon name="x" :size="13" /> {{ sendError }}</div>
              <div class="center gap10" style="margin-top:20px">
                <button class="btn btn-ghost" style="flex:1;justify-content:center" @click="sendStep = 'form'">Back</button>
                <button class="btn btn-primary" style="flex:1;justify-content:center" :disabled="sendLoading" @click="confirmSend">
                  <span v-if="sendLoading" class="wv-spin" />
                  <AppIcon v-else name="send" :size="14" />
                  {{ sendLoading ? 'Sending…' : 'Confirm & Send' }}
                </button>
              </div>
            </template>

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

              <div class="wv-modal-field">
                <label>Recipient phone or email</label>
                <input v-model="sendForm.recipient" placeholder="+233 24 000 0000 or email@example.com" @keyup.enter="lookupRecipient" />
              </div>
              <div class="wv-modal-field">
                <label>Amount ({{ currCode }})</label>
                <div class="wv-amount-field">
                  <span>{{ currency.symbol?.value ?? currCode }}</span>
                  <input v-model="sendForm.amount" inputmode="decimal" placeholder="0.00" @input="sendForm.amount = (sendForm.amount as string).replace(/[^0-9.]/g,'')" />
                </div>
              </div>
              <div class="wv-modal-field">
                <label>Note <span class="wv-opt">(optional)</span></label>
                <input v-model="sendForm.note" placeholder="e.g. Payment for goods" />
              </div>

              <div v-if="sendError" class="wv-modal-err"><AppIcon name="x" :size="13" /> {{ sendError }}</div>

              <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:20px" :disabled="sendLoading" @click="lookupRecipient">
                <span v-if="sendLoading" class="wv-spin" />
                <AppIcon v-else name="send" :size="14" />
                {{ sendLoading ? 'Looking up…' : 'Next' }}
              </button>
            </template>

          </div>
        </div>
      </template>
    </Teleport>

    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <!-- Statement Modal                                                         -->
    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="showStatement">
        <div class="modal-scrim" @click="showStatement = false" />
        <div class="modal-wrap wv-stmt-wrap">
          <div class="modal-card wv-stmt-card">

            <div class="between" style="margin-bottom:20px">
              <div>
                <h3 style="font-size:17px;font-weight:700">Store Statement</h3>
                <p class="muted" style="font-size:12.5px;margin:3px 0 0">Filter by month and download</p>
              </div>
              <div class="center gap10">
                <button class="btn btn-ghost btn-sm" @click="printStatement">
                  <AppIcon name="download" :size="14" /> Download
                </button>
                <button class="icon-btn" @click="showStatement = false"><AppIcon name="x" /></button>
              </div>
            </div>

            <div class="wv-modal-field" style="max-width:200px;margin-bottom:20px">
              <label>Month</label>
              <input v-model="stmtMonth" type="month" />
            </div>

            <div class="wv-stmt-summary">
              <div class="wv-stmt-sum-item green">
                <div class="wv-stmt-sum-lbl">Total Credits</div>
                <div class="wv-stmt-sum-val">+{{ fmt(stmtCredits) }}</div>
              </div>
              <div class="wv-stmt-sum-item red">
                <div class="wv-stmt-sum-lbl">Total Debits</div>
                <div class="wv-stmt-sum-val">−{{ fmt(stmtDebits) }}</div>
              </div>
              <div class="wv-stmt-sum-item">
                <div class="wv-stmt-sum-lbl">Net</div>
                <div class="wv-stmt-sum-val" :style="{ color: stmtCredits - stmtDebits >= 0 ? '#15803d' : 'var(--danger)' }">
                  {{ stmtCredits - stmtDebits >= 0 ? '+' : '−' }}{{ fmt(Math.abs(stmtCredits - stmtDebits)) }}
                </div>
              </div>
              <div class="wv-stmt-sum-item">
                <div class="wv-stmt-sum-lbl">Transactions</div>
                <div class="wv-stmt-sum-val">{{ stmtFiltered.length }}</div>
              </div>
            </div>

            <div class="wv-stmt-list">
              <div v-if="stmtFiltered.length === 0" class="empty" style="padding:32px">
                <div class="empty-icon"><AppIcon name="receipt" :size="22" /></div>
                <h4 style="font-size:14px">No transactions this month</h4>
              </div>
              <div v-for="t in stmtFiltered" :key="t.id" class="wv-stmt-row">
                <div class="wv-txn-ico" style="width:34px;height:34px;border-radius:9px;flex:0 0 34px" :style="{ background: isCredit(t) ? '#dcfce7' : '#fef2f2', color: isCredit(t) ? '#15803d' : 'var(--danger)' }">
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

    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <!-- Transaction Detail Modal                                                -->
    <!-- ════════════════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <template v-if="selectedTxn">
        <div class="modal-scrim" @click="closeTxn" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:420px">
            <div class="between" style="margin-bottom:24px">
              <h3 style="font-size:17px;font-weight:800">Transaction Details</h3>
              <button class="icon-btn" @click="closeTxn"><AppIcon name="x" /></button>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-bottom:28px">
              <div class="wv-txn-ico" style="width:64px;height:64px;border-radius:18px" :style="{ background: isCredit(selectedTxn) ? '#dcfce7' : '#fef2f2', color: isCredit(selectedTxn) ? '#15803d' : 'var(--danger)' }">
                <AppIcon :name="isCredit(selectedTxn) ? 'arrowDown' : 'arrowUp'" :size="28" />
              </div>
              <div style="font-family:var(--font-head);font-size:32px;font-weight:900;letter-spacing:-.02em" :style="{ color: isCredit(selectedTxn) ? '#15803d' : 'var(--ink)' }">
                {{ isCredit(selectedTxn) ? '+' : '−' }}{{ fmt(Number(selectedTxn.amount)) }}
              </div>
              <div style="font-size:13px;color:var(--muted);font-weight:500">{{ isCredit(selectedTxn) ? 'Credit' : 'Debit' }}</div>
            </div>
            <div class="wv-txn-detail-list">
              <div class="wv-txn-detail-row"><span class="wv-txn-detail-lbl">Description</span><span class="wv-txn-detail-val">{{ selectedTxn.description ?? selectedTxn.type }}</span></div>
              <div class="wv-txn-detail-row">
                <span class="wv-txn-detail-lbl">Reference</span>
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="wv-ref-pill" style="font-size:12px">{{ selectedTxn.reference ?? '—' }}</span>
                  <CopyButton
                    v-if="selectedTxn.reference"
                    :text="selectedTxn.reference"
                    icon-only
                    label="Copy reference"
                  />
                </div>
              </div>
              <div class="wv-txn-detail-row"><span class="wv-txn-detail-lbl">Date & Time</span><span class="wv-txn-detail-val">{{ fmtDateTime(selectedTxn.createdAt) }}</span></div>
              <div v-if="selectedTxn.balanceBefore != null" class="wv-txn-detail-row"><span class="wv-txn-detail-lbl">Balance Before</span><span class="wv-txn-detail-val">{{ fmt(Number(selectedTxn.balanceBefore)) }}</span></div>
              <div v-if="selectedTxn.balanceAfter != null" class="wv-txn-detail-row"><span class="wv-txn-detail-lbl">Balance After</span><span class="wv-txn-detail-val" style="font-weight:700;color:var(--ink)">{{ fmt(Number(selectedTxn.balanceAfter)) }}</span></div>
              <div class="wv-txn-detail-row">
                <span class="wv-txn-detail-lbl">Status</span>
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
/* Header */
.wv-header { display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:var(--gap); }
.wv-title  { font-size:22px;font-weight:800;margin:0 0 4px; }
.wv-sub    { font-size:13.5px;color:var(--muted);margin:0; }

/* Top grid */
.wv-top-grid { display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);margin-bottom:var(--gap);align-items:start; }

/* Balance card */
.wv-balance-card {
  background:linear-gradient(140deg,#071c0e 0%,#0a3d1a 30%,#0f5c2d 60%,#16A34A 100%);
  border-radius:var(--r-xl);padding:0;overflow:hidden;position:relative;min-height:240px;
}
.wv-bc-noise {
  position:absolute;inset:0;pointer-events:none;z-index:0;
  background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E");
}
.wv-bc-orb  { position:absolute;border-radius:50%;pointer-events:none; }
.wv-bc-orb1 { width:300px;height:300px;top:-100px;right:-60px;background:radial-gradient(circle,rgba(74,222,128,.18),transparent 70%); }
.wv-bc-orb2 { width:200px;height:200px;bottom:-60px;left:-40px;background:radial-gradient(circle,rgba(255,255,255,.06),transparent 70%); }
.wv-bc-inner { position:relative;z-index:1;padding:28px; }
.wv-bc-top  { display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:24px; }
.wv-bc-lbl  { font-size:12px;color:rgba(255,255,255,.55);font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px; }
.wv-bc-amount { font-family:var(--font-head);font-size:38px;font-weight:900;color:#fff;letter-spacing:-.03em;line-height:1; }
.wv-bc-pill { display:inline-flex;align-items:center;gap:6px;background:rgba(74,222,128,.18);border:1px solid rgba(74,222,128,.3);color:#4ade80;font-size:12px;font-weight:600;padding:5px 12px;border-radius:30px; }
.wv-bc-dot  { width:6px;height:6px;border-radius:50%;background:#4ade80;display:inline-block;animation:pulse 2s infinite; }
@keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:.4 } }

.wv-bc-actions { display:grid;grid-template-columns:repeat(4,1fr);gap:10px; }
.wv-bc-btn {
  display:flex;flex-direction:column;align-items:center;gap:7px;
  background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);
  border-radius:var(--r);padding:12px 8px;cursor:pointer;color:rgba(255,255,255,.85);
  font-size:11.5px;font-weight:600;transition:all var(--t-fast);
}
.wv-bc-btn:hover { background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.2); }
.wv-bc-btn-ico { width:36px;height:36px;border-radius:10px;background:rgba(255,255,255,.12);display:grid;place-items:center; }

/* KPI grid */
.wv-kpi-grid { display:grid;grid-template-columns:1fr 1fr;gap:14px; }
.wv-kpi-card { background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:18px 20px;box-shadow:var(--shadow-sm);transition:all var(--t-base); }
.wv-kpi-card:hover { transform:translateY(-2px);box-shadow:var(--shadow-md); }
.wv-kpi-top   { display:flex;align-items:center;justify-content:space-between;margin-bottom:12px; }
.wv-kpi-value { font-family:var(--font-head);font-size:22px;font-weight:800;color:var(--ink);letter-spacing:-.02em;margin-bottom:4px; }
.wv-kpi-label { font-size:12.5px;color:var(--muted);font-weight:500; }

/* Skeleton */
.wv-skeleton  { display:block;background:linear-gradient(90deg,rgba(255,255,255,.08) 25%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.08) 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
.wv-skel-line { display:block;height:22px;width:80px;border-radius:6px;background:linear-gradient(90deg,var(--surface-2) 25%,var(--surface-3) 50%,var(--surface-2) 75%);background-size:200% 100%;animation:shimmer 1.4s infinite; }
@keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }

/* Transactions */
.wv-txn-head { display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:16px;padding:var(--pad) var(--pad) 16px; }
.wv-filter-tabs { display:flex;padding:3px;background:var(--surface-3);border:1px solid var(--border);border-radius:10px;gap:2px; }
.wv-filter-btn  { padding:6px 13px;border-radius:8px;border:none;background:none;font-weight:600;font-size:13px;color:var(--muted);cursor:pointer;transition:all var(--t-fast); }
.wv-filter-btn.on { background:var(--surface);color:var(--ink);box-shadow:var(--shadow-xs); }
.wv-txn-ico     { width:38px;height:38px;border-radius:11px;display:grid;place-items:center;flex:0 0 38px; }
.wv-ref-pill    { font-family:ui-monospace,'SF Mono',Menlo,monospace;font-size:12px;background:var(--surface-3);color:var(--muted);padding:3px 8px;border-radius:6px; }
.wv-amount      { font-family:var(--font-head);font-size:15px;font-weight:800; }
.wv-txn-footer  { display:flex;align-items:center;justify-content:space-between;padding:14px var(--pad);border-top:1px solid var(--border-3); }
.wv-txn-skeleton { height:52px;border-radius:10px;background:linear-gradient(90deg,var(--surface-2) 25%,var(--surface-3) 50%,var(--surface-2) 75%);background-size:200% 100%;animation:shimmer 1.4s infinite; }
.txn-row:hover td { background:var(--surface-2); }
.txn-row:hover td:first-child { border-radius:var(--r) 0 0 var(--r); }
.txn-row:hover td:last-child  { border-radius:0 var(--r) var(--r) 0; }

/* Modal shared */
.wv-modal-field { display:flex;flex-direction:column;gap:6px;margin-bottom:14px; }
.wv-modal-field label { font-size:13px;font-weight:600;color:var(--ink-2); }
.wv-modal-field input { height:42px;border:1.5px solid var(--border);border-radius:10px;padding:0 14px;font-size:14px;color:var(--ink);background:var(--bg);font-family:inherit;outline:none;transition:border-color var(--t-fast); }
.wv-modal-field input:focus { border-color:var(--accent); }
.wv-modal-field input[type=month] { padding:0 12px; }
.wv-opt { color:var(--muted-2);font-weight:400;font-size:12px; }

.wv-amount-field { display:flex;align-items:center;border:1.5px solid var(--border);border-radius:10px;overflow:hidden;background:var(--bg);transition:border-color var(--t-fast); }
.wv-amount-field:focus-within { border-color:var(--accent); }
.wv-amount-field > span { padding:0 12px 0 14px;font-size:15px;font-weight:700;color:var(--accent);white-space:nowrap; }
.wv-amount-field input { flex:1;height:42px;border:none;background:transparent;font-size:17px;font-weight:700;color:var(--ink);padding:0;outline:none;font-family:var(--font-head); }

.wv-bal-hint { font-size:12px;color:var(--muted);margin-top:2px; }
.wv-modal-err { display:flex;align-items:center;gap:7px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:13px;padding:10px 14px;border-radius:10px;margin-top:4px; }
.wv-success-pop { width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#16a34a);display:grid;place-items:center;color:#fff;margin:0 auto; }

/* Withdraw method toggle */
.wv-method-row { display:grid;grid-template-columns:1fr 1fr;gap:10px; }
.wv-method-btn { display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 14px;border:1.5px solid var(--border);border-radius:12px;background:var(--surface);cursor:pointer;font-size:13.5px;font-weight:600;color:var(--ink);transition:all var(--t-fast); }
.wv-method-btn:hover { border-color:var(--accent); }
.wv-method-btn.on { border-color:var(--accent);background:var(--green-50);box-shadow:0 0 0 3px rgba(22,163,74,.12); }

/* Send confirm */
.wv-confirm-box { background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:16px; }
.wv-confirm-row { display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-3);font-size:14px; }
.wv-confirm-row:last-child { border-bottom:none; }
.wv-confirm-row span { color:var(--muted); }

/* Statement */
.wv-stmt-wrap .modal-card { max-width:540px; }
.wv-stmt-card  { max-height:86vh;overflow:hidden;display:flex;flex-direction:column; }
.wv-stmt-summary { display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px; }
.wv-stmt-sum-item { background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px; }
.wv-stmt-sum-item.green { background:#f0fdf4;border-color:#bbf7d0; }
.wv-stmt-sum-item.red   { background:#fef2f2;border-color:#fecaca; }
.wv-stmt-sum-lbl { font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px; }
.wv-stmt-sum-val { font-family:var(--font-head);font-size:16px;font-weight:800;color:var(--ink); }
.wv-stmt-list { flex:1;overflow-y:auto;border:1px solid var(--border);border-radius:12px; }
.wv-stmt-row  { display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border-3); }
.wv-stmt-row:last-child { border-bottom:none; }

/* Transaction detail */
.wv-txn-detail-list { display:flex;flex-direction:column;gap:0;border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden; }
.wv-txn-detail-row  { display:flex;align-items:center;justify-content:space-between;padding:13px 18px;border-bottom:1px solid var(--border);gap:12px; }
.wv-txn-detail-row:last-child { border-bottom:none; }
.wv-txn-detail-lbl { font-size:13px;color:var(--muted);font-weight:500;flex:0 0 auto; }
.wv-txn-detail-val { font-size:13.5px;color:var(--ink);font-weight:600;text-align:right; }

/* Spinner */
.wv-spin { width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:spin .6s linear infinite;flex:0 0 14px; }
@keyframes spin { to { transform:rotate(360deg) } }

@media (max-width:900px) {
  .wv-top-grid { grid-template-columns:1fr; }
  .wv-stmt-summary { grid-template-columns:1fr 1fr; }
}

@media print {
  .wv-stmt-card { max-height:none;overflow:visible; }
}
</style>
