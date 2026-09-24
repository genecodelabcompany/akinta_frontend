<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { publicService, type MappedStore } from '@/services/public'
import { TINTS } from '@/data'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()
const search = ref('')
const activeFilter = ref('All')

const stores = ref<MappedStore[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const list = await publicService.getStores(60)
    stores.value = list
  } catch (e) {
    console.error('Failed to load stores', e)
  } finally {
    loading.value = false
  }
})

const cats = computed(() => ['All', ...new Set(stores.value.map(s => s.cat))])

const filtered = computed(() => {
  let list = stores.value
  if (search.value) list = list.filter(s => s.name.toLowerCase().includes(search.value.toLowerCase()) || s.cat.toLowerCase().includes(search.value.toLowerCase()))
  if (activeFilter.value !== 'All') list = list.filter(s => s.cat === activeFilter.value)
  return list
})

const TINT_BG: Record<string, [string, string]> = {
  blue:   ['#dbeafe', '#1d4ed8'],
  rose:   ['#fce7f3', '#be185d'],
  green:  ['#dcfce7', '#15803d'],
  gold:   ['#fef9c3', '#92400e'],
  violet: ['#ede9fe', '#6d28d9'],
  teal:   ['#ccfbf1', '#0f766e'],
  slate:  ['#f1f5f9', '#475569'],
}

function stars(n: number) { return Array.from({ length: 5 }, (_, i) => i < n) }
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="empty" style="padding:80px 0">
      <div class="empty-icon"><AppIcon name="sparkles" :size="28" /></div>
      <p>Loading stores...</p>
    </div>

    <template v-else>
      <!-- Toolbar -->
      <div class="sv-toolbar">
        <div class="search" style="min-width:260px">
          <AppIcon name="search" :size="16" />
          <input v-model="search" placeholder="Search stores or categories…" />
        </div>
        <div class="sv-cats">
          <button
            v-for="c in cats"
            :key="c"
            class="sv-cat-btn"
            :class="{ active: activeFilter === c }"
            @click="activeFilter = c"
          >{{ c }}</button>
        </div>
      </div>

      <!-- Grid -->
      <div class="sv-grid">
        <div
          v-for="s in filtered"
          :key="s.id"
          class="sv-card"
          @click="router.push(`/buyer/store/${s.id}`)"
        >
          <!-- Banner strip -->
          <div
            class="sv-banner"
            :style="{ background: `linear-gradient(135deg, ${TINT_BG[s.tint]?.[0]} 0%, ${TINT_BG[s.tint]?.[0]}88 100%)` }"
          >
            <div
              class="sv-avatar"
              :style="{ background: TINT_BG[s.tint]?.[0], color: TINT_BG[s.tint]?.[1] }"
            >
              {{ s.name.split(' ').map((w: string) => w[0]).slice(0, 2).join('') }}
            </div>
          </div>

          <!-- Info -->
          <div class="sv-info">
            <div class="sv-name">{{ s.name }}</div>
            <div class="sv-meta">{{ s.cat }} · {{ s.followers }}</div>
            <div class="sv-rating">
              <span v-for="(on, i) in stars(Math.round(s.rating))" :key="i">
                <AppIcon name="star" :size="12" :style="{ color: on ? '#F59E0B' : 'var(--border)' }" />
              </span>
              <span class="sv-rating-val">{{ s.rating }}</span>
            </div>

            <div class="sv-foot">
              <div class="sv-verified">
                <AppIcon name="shield" :size="12" style="color:var(--accent)" />
                Verified
              </div>
              <button
                class="btn btn-primary btn-sm"
                @click.stop="router.push(`/buyer/store/${s.id}`)"
              >
                Visit store
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="filtered.length === 0 && !loading" class="empty" style="padding:60px 0">
        <div class="empty-icon"><AppIcon name="bag" :size="28" /></div>
        <h4>No stores found</h4>
        <p>Try a different search or filter.</p>
      </div>
    </template>

  </div>
</template>

<style scoped>
.sv-toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: var(--gap);
  flex-wrap: wrap;
}

.sv-cats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.sv-cat-btn {
  padding: 6px 14px;
  border-radius: 20px;
  border: 1.5px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--t-fast);
  font-family: inherit;
}

.sv-cat-btn:hover { border-color: var(--accent); color: var(--accent); }
.sv-cat-btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }

.sv-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--gap);
}

.sv-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-xl);
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow var(--t-base), transform var(--t-base);
}

.sv-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.sv-banner {
  height: 72px;
  display: flex;
  align-items: flex-end;
  padding: 0 16px;
  position: relative;
}

.sv-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 16px;
  font-weight: 900;
  font-family: var(--font-head);
  border: 3px solid var(--surface);
  position: absolute;
  bottom: -20px;
  left: 16px;
  box-shadow: var(--shadow-sm);
}

.sv-info {
  padding: 28px 16px 16px;
}

.sv-name { font-size: 15px; font-weight: 800; color: var(--ink); margin-bottom: 3px; }
.sv-meta { font-size: 12px; color: var(--muted); font-weight: 500; margin-bottom: 6px; }

.sv-rating {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-bottom: 14px;
}

.sv-rating-val { font-size: 12.5px; font-weight: 800; color: var(--ink); margin-left: 4px; }

.sv-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sv-verified {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  color: var(--accent);
  font-weight: 600;
}

@media (max-width: 900px) { .sv-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 600px) { .sv-grid { grid-template-columns: 1fr; } }
</style>