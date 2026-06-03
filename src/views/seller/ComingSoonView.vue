<script setup lang="ts">
import AppTile from '@/components/AppTile.vue'
import PageHead from '@/components/PageHead.vue'

defineProps<{
  title?: string
  icon?: string
}>()
</script>

<template>
  <div class="view-anim">
    <PageHead :title="title ?? 'Coming Soon'" />
    <div class="card card-pad" style="display:grid;place-items:center;padding:70px;text-align:center">
      <AppTile :icon="icon ?? 'sparkles'" tint="green" :size="64" :radius="18" />
      <h3 style="margin-top:18px;font-size:19px">{{ title }} module</h3>
      <p class="muted" style="max-width:380px;margin-top:8px;line-height:1.6">
        This area is part of the KINTA seller suite. The interactive prototype focuses on the core selling flows — ask to build this section out next.
      </p>
      <div class="center" style="gap:12px;margin-top:24px">
        <RouterLink to="/seller/dashboard" class="btn btn-ghost">← Go to Dashboard</RouterLink>
      </div>
    </div>
  </div>
</template>
