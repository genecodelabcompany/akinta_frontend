import { ref, computed, type InjectionKey, type Ref, type ComputedRef } from 'vue'
import { CURRENCIES } from '@/data'
import type { CurrencyCode, FmtFn } from '@/types'

export interface CurrencyStore {
  code: Ref<CurrencyCode>
  fmt: ComputedRef<FmtFn>
  setCurrency: (c: CurrencyCode) => void
}

export const CurrencyKey: InjectionKey<CurrencyStore> = Symbol('currency')

export function makeFmt(code: CurrencyCode): FmtFn {
  const c = CURRENCIES[code]
  return (base, opts = {}) => {
    const dec = opts.decimals ?? 2
    const v = base * c.rate
    const s = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
    return `${c.symbol}${opts.tight ? '' : ' '}${s}`
  }
}

export function createCurrencyStore(): CurrencyStore {
  const code = ref<CurrencyCode>('GHS')
  const fmt = computed<FmtFn>(() => makeFmt(code.value))
  const setCurrency = (c: CurrencyCode) => { code.value = c }
  return { code, fmt, setCurrency }
}
