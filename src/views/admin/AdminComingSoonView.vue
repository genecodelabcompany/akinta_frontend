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
        Part of the KINTA admin control center. This prototype focuses on the core platform-operations surfaces — ask to build this section out next.
      </p>
      <div class="center" style="gap:12px;margin-top:24px">
        <button class="btn btn-ghost" @click="router.push('/admin/dashboard')">← Dashboard</button>
      </div>
    </div>
  </div>
</template>
