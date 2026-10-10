<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { walletService } from '@/services/wallet'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps<{ open: boolean; balance?: number }>()
const emit = defineEmits<{ close: []; done: [] }>()

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const step     = ref<'form' | 'success'>('form')
const method   = ref('momo')
const amount   = ref('')
const account  = ref('')
const loading  = ref(false)

const quick = [50, 100, 200, 500]
const balance = computed(() => props.balance ?? 0)

const methods = [
  { id: 'momo',  label: 'Mobile Money', icon: 'phone'  },
  { id: 'bank',  label: 'Bank Transfer', icon: 'landmark' },
]

async function withdraw() {
  const amt = Number(amount.value)
  if (!amt || amt <= 0 || !account.value) return toast.error('Enter an amount and account')
  if (amt > balance.value) return toast.error('Amount exceeds available balance')
  loading.value = true
  try {
    await walletService.withdraw({
      amount: amt,
      currency: 'GHS',
      method: method.value === 'bank' ? 'BANK' : 'MOMO',
      bankDetails: { accountNumber: account.value, provider: method.value },
    })
    step.value = 'success'
    emit('done')
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

function reset() {
  step.value = 'form'
  amount.value = ''
  account.value = ''
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-scrim" @click="emit('close')" />
    <div v-if="open" class="modal" style="max-width:460px">
      <div class="modal-head">
        <h3>{{ step === 'success' ? 'Withdrawal requested' : 'Withdraw earnings' }}</h3>
        <button class="icon-btn" @click="reset"><AppIcon name="x" /></button>
      </div>
      <div class="modal-body">

        <!-- Success state -->
        <template v-if="step === 'success'">
          <div style="text-align:center;padding:20px 0">
            <div style="width:68px;height:68px;border-radius:50%;background:var(--green-soft);display:grid;place-items:center;margin:0 auto 18px">
              <AppIcon name="check" :size="32" style="color:var(--green)" />
            </div>
            <h3 style="font-size:20px;margin:0 0 8px">Withdrawal in progress</h3>
            <p class="muted" style="font-size:14px;margin:0 0 24px;line-height:1.6">
              <strong>{{ fmt(Number(amount)) }}</strong> is on its way to your
              {{ methods.find(m => m.id === method)?.label }}. Usually arrives within 1–3 hours.
            </p>
            <div style="background:var(--surface-2);border-radius:var(--r-sm);padding:14px;font-size:13px;color:var(--muted);margin-bottom:20px">
              Reference: <strong style="color:var(--ink)">WD-{{ Math.floor(Math.random()*900000+100000) }}</strong>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center" @click="reset">Done</button>
          </div>
        </template>

        <!-- Form state -->
        <template v-else>
          <!-- Balance display -->
          <div style="background:var(--surface-2);border-radius:var(--r-sm);padding:14px 16px;margin-bottom:20px;display:flex;align-items:center;justify-content:space-between">
            <div>
              <div class="muted" style="font-size:12.5px">Available balance</div>
              <div style="font-weight:800;font-size:20px;font-family:var(--font-head);color:var(--ink)">{{ fmt(balance) }}</div>
            </div>
            <AppIcon name="wallet" :size="28" style="color:var(--muted-2)" />
          </div>

          <!-- Amount -->
          <div class="form-group">
            <label>Amount</label>
            <div style="position:relative">
              <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);font-weight:700;color:var(--muted)">GH₵</span>
              <input v-model="amount" type="number" class="form-input" placeholder="0.00" style="padding-left:52px" :max="balance" />
            </div>
            <div style="display:flex;gap:8px;margin-top:10px">
              <button
                v-for="q in quick"
                :key="q"
                class="btn btn-ghost btn-sm"
                style="flex:1"
                @click="amount = String(q)"
              >{{ fmt(q) }}</button>
            </div>
          </div>

          <!-- Method -->
          <div class="form-group">
            <label>Withdrawal method</label>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label
                v-for="m in methods"
                :key="m.id"
                :class="['method-opt', method === m.id ? 'selected' : '']"
                style="cursor:pointer"
                @click="method = m.id"
              >
                <AppIcon :name="m.icon" :size="18" style="color:var(--muted)" />
                <span>{{ m.label }}</span>
                <div style="margin-left:auto;width:18px;height:18px;border-radius:50%;border:2px solid var(--border);background:var(--surface);display:grid;place-items:center;flex:0 0 18px">
                  <div v-if="method===m.id" style="width:10px;height:10px;border-radius:50%;background:var(--accent)" />
                </div>
              </label>
            </div>
          </div>

          <!-- Account number -->
          <div class="form-group">
            <label>{{ method === 'bank' ? 'Account number' : method === 'wallet' ? 'KINTA username' : 'MoMo number' }}</label>
            <input v-model="account" class="form-input" :placeholder="method === 'bank' ? '0123456789' : method === 'wallet' ? '@username' : '+233 24 000 0000'" />
          </div>

          <button
            class="btn btn-primary"
            style="width:100%;justify-content:center;margin-top:8px"
            :disabled="loading || !amount || !account"
            @click="withdraw"
          >
            <template v-if="loading">
              <svg style="animation:spin 1s linear infinite;width:18px;height:18px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Processing…
            </template>
            <template v-else>
              <AppIcon name="send" :size="16" /> Withdraw {{ amount ? fmt(Number(amount)) : '' }}
            </template>
          </button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
@keyframes spin { to { transform: rotate(360deg); } }
.method-opt {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px;
  border: 1px solid var(--border); border-radius: var(--r-sm); font-size: 14px; font-weight: 500;
  transition: .14s;
}
.method-opt.selected { border-color: var(--accent); background: var(--green-soft); }
</style>
