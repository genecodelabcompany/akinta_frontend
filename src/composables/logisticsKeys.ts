import type { InjectionKey } from 'vue'
import type { DeliveryJob } from '@/data/logistics'

export const OpenJobDetailKey: InjectionKey<(j: DeliveryJob) => void> = Symbol('openJobDetail')
