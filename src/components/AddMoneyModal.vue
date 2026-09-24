<script setup lang="ts">
import { ref, computed, inject, watch } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { CURRENCIES } from '@/data'
import { walletService } from '@/services/wallet'
import AppIcon from './AppIcon.vue'
import AppTile from './AppTile.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; topupSuccess: [] }>()

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const sym = computed(() => CURRENCIES[currency.code.value].symbol)

const amount    = ref('')
const method    = ref('momo')
const done      = ref(false)
const loading   = ref(false)
const errorMsg  = ref('')
const val       = computed(() => parseFloat(amount.value) || 0)

const quick = [50, 100, 200, 500]
const methods = [
  { id: 'momo', label: 'Mobile Money',       sub: 'MTN · 024···891',    icon: 'whatsapp', tint: 'gold'   },
  { id: 'card', label: 'Debit / Credit Card', sub: 'Visa ···· 4821',     icon: 'wallet',   tint: 'blue'   },
  { id: 'bank', label: 'Bank Transfer',       sub: 'GCB Bank',           icon: 'dollar',   tint: 'green'  },
]

async function addMoney() {
  if (val.value <= 0) return
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await walletService.initializeTopup(val.value, currency.code.value)
    if (res.paid || res.simulated) {
      // Dev mode — wallet credited immediately
      done.value = true
      emit('topupSuccess')
    } else if (res.authorizationUrl) {
      // Production — open Paystack checkout in a new tab
      window.open(res.authorizationUrl, '_blank')
      done.value = true
    }
  } catch (e: any) {
    errorMsg.value = e?.response?.data?.message ?? 'Something went wrong. Please try again.'
  } finally {
    loading.value = false
  }
}

watch(() => props.open, (v) => {
  if (v) { amount.value = ''; method.value = 'momo'; done.value = false; errorMsg.value = '' }
})
</script>

<template>
  <Teleport to="body">
    <template v-if="open">
      <div class="modal-scrim" @click="emit('close')" />
      <div class="modal-wrap">
        <div class="modal-card">
          <template v-if="!done">
            <div class="between" style="margin-bottom:18px">
              <div class="center" style="gap:12px">
                <AppTile icon="wallet" tint="green" :size="42" :radius="12" />
                <div>
                  <h3 style="font-size:18px">Add Money</h3>
                  <div class="muted" style="font-size:12.5px">Top up your KINTA Wallet</div>
                </div>
              </div>
              <button class="icon-btn" @click="emit('close')"><AppIcon name="x" /></button>
            </div>

            <label class="muted" style="font-size:12.5px;font-weight:600">Amount</label>
            <div class="amount-field">
              <span class="cur">{{ sym }}</span>
              <input
                v-model="amount"
                autofocus
                inputmode="decimal"
                placeholder="0.00"
                @input="amount = (amount as string).replace(/[^0-9.]/g, '')"
              />
            </div>

            <div class="center" style="gap:8px;margin-top:12px;flex-wrap:wrap">
              <button
                v-for="q in quick" :key="q"
                :class="['btn btn-sm', val === q ? 'btn-dark' : 'btn-ghost']"
                @click="amount = String(q)"
              >+{{ fmt(q, { decimals: 0 }) }}</button>
            </div>

            <label class="muted" style="font-size:12.5px;font-weight:600;display:block;margin:20px 0 8px">
              Payment method
            </label>
            <div class="col" style="gap:9px">
              <button
                v-for="m in methods" :key="m.id"
                :class="['pay-method', method === m.id ? 'on' : '']"
                @click="method = m.id"
              >
                <AppTile :icon="m.icon" :tint="m.tint" :size="38" />
                <div style="flex:1;text-align:left">
                  <div class="cell-strong" style="font-size:14px">{{ m.label }}</div>
                  <div class="muted" style="font-size:12px">{{ m.sub }}</div>
                </div>
                <span class="radio-dot" />
              </button>
            </div>

            <div v-if="errorMsg" style="margin-top:12px;padding:10px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#b91c1c;font-size:13px">
              {{ errorMsg }}
            </div>

            <button
              class="btn btn-primary"
              style="width:100%;justify-content:center;margin-top:22px"
              :disabled="val <= 0 || loading"
              @click="addMoney"
            >
              <span v-if="loading" class="am-spin" />
              <AppIcon v-else name="shield" />
              {{ loading ? 'Processing…' : (val > 0 ? `Add ${fmt(val)}` : 'Add money') }}
            </button>
          </template>

          <template v-else>
            <div style="text-align:center;padding:14px 6px">
              <div class="success-pop">
                <AppIcon name="check" :size="34" />
              </div>
              <h3 style="font-size:20px;margin-top:18px">{{ fmt(val) }} added</h3>
              <p class="muted" style="font-size:13.5px;margin-top:8px;line-height:1.5">
                Your KINTA Wallet has been topped up successfully.
              </p>
              <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:22px" @click="emit('close')">Done</button>
            </div>
          </template>
        </div>
      </div>
    </template>
  </Teleport>
</template>

<style scoped>
.am-spin {
  width: 15px; height: 15px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,.35); border-top-color: #fff;
  animation: spin .6s linear infinite; flex: 0 0 15px;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
