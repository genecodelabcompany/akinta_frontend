<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { TINTS } from '@/data'
import { storesService } from '@/services/stores'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()
const search = ref('')
const raw = ref<any[]>([])

const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

const stores = computed(() =>
  raw.value.map((s) => ({
    name: s.name,
    slug: s.slug,
    cat: s.category?.name || 'General',
    followers: s.followerCount || 0,
    rating: Number(s.rating || 0),
    verified: s.isVerified,
    tint: tintFor(s.id),
  })),
)
const filtered = computed(() => stores.value.filter((s) => !search.value || s.name.toLowerCase().includes(search.value.toLowerCase())))

onMounted(async () => {
  try { raw.value = (await storesService.list()) || [] } catch { raw.value = [] }
})
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:18px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">
        Discover trusted stores near you
      </p>
      <div class="search" style="min-width:260px">
        <AppIcon name="search" :size="17" />
        <input v-model="search" placeholder="Search stores…" />
      </div>
    </div>

    <div v-if="!filtered.length" class="card card-pad" style="text-align:center;color:var(--muted);padding:40px">No stores found.</div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr)">
      <div
        v-for="s in filtered"
        :key="s.slug"
        class="card card-pad"
        style="display:flex;align-items:center;gap:14px"
      >
        <div
          :style="{
            width:'60px', height:'60px', borderRadius:'50%',
            background: TINTS[s.tint][0], color: TINTS[s.tint][1],
            display:'grid', placeItems:'center',
            fontWeight:800, fontFamily:'var(--font-head)', fontSize:'17px',
            flex:'0 0 60px',
          }"
        >{{ s.name.split(' ').map((w: string) => w[0]).slice(0,2).join('') }}</div>

        <div style="flex:1;min-width:0">
          <div class="cell-strong" style="font-size:15px">{{ s.name }}</div>
          <div class="muted" style="font-size:12.5px">{{ s.cat }} · {{ s.followers }} followers</div>
          <div style="margin-top:5px;display:inline-flex;align-items:center;gap:3px;font-size:12.5px;font-weight:700">
            <AppIcon name="star" :size="13" style="color:#F59E0B" />
            {{ s.rating }}
          </div>
        </div>

        <button
          class="btn btn-primary btn-sm"
          @click="router.push('/buyer/categories')"
        >Visit</button>
      </div>
    </div>
  </div>
</template>
