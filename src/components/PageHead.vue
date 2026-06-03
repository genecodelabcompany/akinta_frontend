<script setup lang="ts">
defineProps<{
  title: string
  sub?: string
}>()
</script>

<template>
  <div class="between" style="margin-bottom:22px">
    <div>
      <h2 style="font-size:22px;font-weight:800">{{ title }}</h2>
      <p v-if="sub" class="muted" style="font-size:13.5px;margin:3px 0 0">{{ sub }}</p>
    </div>
    <div>
      <slot />
    </div>
  </div>
</template>
