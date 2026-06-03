<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { buyerStores } from '@/data/buyer'
import { TINTS } from '@/data'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()
const search = ref('')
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

    <div class="grid" style="grid-template-columns:repeat(3,1fr)">
      <div
        v-for="s in buyerStores.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()))"
        :key="s.name"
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
