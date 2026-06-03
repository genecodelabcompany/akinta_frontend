<script setup lang="ts">
import { ref, computed, inject, watch } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { CURRENCIES } from '@/data'
import AppIcon from './AppIcon.vue'
import AppTile from './AppTile.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const sym = computed(() => CURRENCIES[currency.code.value].symbol)

const amount = ref('')
const method = ref('momo')
const done = ref(false)
const val = computed(() => parseFloat(amount.value) || 0)

const quick = [50, 100, 200, 500]
const methods = [
  { id: 'momo', label: 'Mobile Money',       sub: 'MTN · 024···891',    icon: 'whatsapp', tint: 'gold'   },
  { id: 'card', label: 'Debit / Credit Card', sub: 'Visa ···· 4821',     icon: 'wallet',   tint: 'blue'   },
  { id: 'bank', label: 'Bank Transfer',       sub: 'GCB Bank',           icon: 'dollar',   tint: 'green'  },
]

watch(() => props.open, (v) => {
  if (v) { amount.value = ''; method.value = 'momo'; done.value = false }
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

            <button
              class="btn btn-primary"
              style="width:100%;justify-content:center;margin-top:22px"
              :disabled="val <= 0"
              @click="done = true"
            >
              <AppIcon name="shield" /> Add {{ val > 0 ? fmt(val) : 'money' }}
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
