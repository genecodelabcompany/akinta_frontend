<script setup lang="ts">
import AppTile from '@/components/AppTile.vue'
import { useRouter } from 'vue-router'

defineProps<{ title?: string; icon?: string }>()
const router = useRouter()
</script>

<template>
  <div class="view-anim">
    <div class="card card-pad" style="display:grid;place-items:center;padding:70px;text-align:center">
      <AppTile :icon="icon ?? 'sparkles'" tint="green" :size="64" :radius="18" />
      <h3 style="margin-top:18px;font-size:19px">{{ title }}</h3>
      <p class="muted" style="max-width:400px;margin-top:8px;line-height:1.6">
        Part of the KINTA shopping experience. Ask to build this section out next.
      </p>
      <div class="center" style="gap:12px;margin-top:24px">
        <button class="btn btn-ghost" @click="router.push('/buyer/home')">← Go to Home</button>
        <button class="btn btn-primary" @click="router.push('/buyer/categories')">Shop now</button>
      </div>
    </div>
  </div>
</template>
