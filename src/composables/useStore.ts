import { ref } from 'vue'
import { storesService } from '@/services/stores'

// Cached current seller store (shared across seller views).
const store = ref<any | null>(null)
const loaded = ref(false)
const loading = ref(false)

export function useStore() {
  /** Load the seller's store once; returns null if they don't have one yet. */
  async function loadStore(force = false) {
    if (loaded.value && !force) return store.value
    loading.value = true
    try {
      store.value = await storesService.myStore()
    } catch (e: any) {
      // 404 → seller hasn't created a store yet; treat as "no store"
      store.value = null
    } finally {
      loaded.value = true
      loading.value = false
    }
    return store.value
  }

  function setStore(s: any) {
    store.value = s
    loaded.value = true
  }

  return { store, loaded, loading, loadStore, setStore }
}
