import { ref, type Ref } from 'vue'
import { toast } from '@/composables/useToast'

export interface AsyncDataOptions {
  /** Show an error toast automatically on failure (default true). */
  toastOnError?: boolean
  /** Run immediately on creation (default false — call run() yourself). */
  immediate?: boolean
}

export interface AsyncData<T> {
  data: Ref<T | null>
  loading: Ref<boolean>
  error: Ref<string | null>
  run: () => Promise<T | null>
}

/** Extract a human-readable message from an axios/API error. */
export function apiErrorMessage(err: any, fallback = 'Something went wrong'): string {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  )
}

/**
 * Wraps an async fetcher with reactive loading/error/data state so views don't
 * repeat the same try/catch/loading boilerplate.
 */
export function useAsyncData<T>(fetcher: () => Promise<T>, opts: AsyncDataOptions = {}): AsyncData<T> {
  const { toastOnError = true, immediate = false } = opts
  const data = ref<T | null>(null) as Ref<T | null>
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function run(): Promise<T | null> {
    loading.value = true
    error.value = null
    try {
      const result = await fetcher()
      data.value = result
      return result
    } catch (err: any) {
      error.value = apiErrorMessage(err)
      // Skip if the axios interceptor already surfaced this (network/5xx/403)
      if (toastOnError && !err?.__toasted) toast.error(error.value)
      return null
    } finally {
      loading.value = false
    }
  }

  if (immediate) run()
  return { data, loading, error, run }
}
