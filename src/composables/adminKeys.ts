import type { InjectionKey } from 'vue'
import type { Order } from '@/types'

export const OpenAdminOrderKey: InjectionKey<(o: Order) => void> = Symbol('openAdminOrder')
