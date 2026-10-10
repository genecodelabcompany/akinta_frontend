import { reactive } from 'vue'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface Toast {
  id: number
  type: ToastType
  message: string
  timeout: number
}

// Module-level singleton store so non-component code (e.g. the axios interceptor)
// can push toasts without a Vue component instance.
const state = reactive<{ items: Toast[] }>({ items: [] })
let nextId = 1

function push(type: ToastType, message: string, timeout = 4000) {
  const id = nextId++
  state.items.push({ id, type, message, timeout })
  if (timeout > 0) {
    setTimeout(() => dismiss(id), timeout)
  }
  return id
}

function dismiss(id: number) {
  const i = state.items.findIndex((t) => t.id === id)
  if (i !== -1) state.items.splice(i, 1)
}

export const toast = {
  success: (m: string, t?: number) => push('success', m, t),
  error: (m: string, t?: number) => push('error', m, t ?? 6000),
  info: (m: string, t?: number) => push('info', m, t),
  warning: (m: string, t?: number) => push('warning', m, t),
}

export function useToast() {
  return { toasts: state.items, toast, dismiss }
}
