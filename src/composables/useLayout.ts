import type { InjectionKey } from 'vue'
import type { Order } from '@/types'

export const OpenOrderKey: InjectionKey<(o: Order) => void> = Symbol('openOrder')
export const OpenAddMoneyKey: InjectionKey<() => void> = Symbol('openAddMoney')
