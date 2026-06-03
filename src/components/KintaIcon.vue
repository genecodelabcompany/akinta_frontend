<script setup lang="ts">
withDefaults(defineProps<{
  size?: number | string
  variant?: 'default' | 'white' | 'color'
}>(), {
  size: 40,
  variant: 'default',
})
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="kig" x1="5%" y1="0%" x2="95%" y2="100%">
        <stop offset="0%" stop-color="#28F07A"/>
        <stop offset="100%" stop-color="#0CB56A"/>
      </linearGradient>
      <linearGradient id="kig-white" x1="5%" y1="0%" x2="95%" y2="100%">
        <stop offset="0%" stop-color="rgba(255,255,255,1)"/>
        <stop offset="100%" stop-color="rgba(255,255,255,0.7)"/>
      </linearGradient>
    </defs>

    <template v-if="variant === 'white'">
      <!-- White version (for dark backgrounds in auth screens) -->
      <rect x="18" y="22" width="54" height="156" rx="18" fill="rgba(255,255,255,0.95)"/>
      <path d="M72,22 L72,102 L148,34 L148,22 Z" fill="rgba(255,255,255,0.95)"/>
      <path d="M72,108 L72,178 L148,178 L148,148 Z" fill="rgba(255,255,255,0.95)"/>
      <path d="M82,44 L82,96 L140,46 L140,32 Z" fill="url(#kig-white)"/>
      <path d="M82,112 L82,164 L140,162 L140,142 Z" fill="url(#kig-white)"/>
      <circle cx="150" cy="16" r="17" fill="rgba(255,255,255,0.95)"/>
    </template>

    <template v-else>
      <!-- Full-colour version -->
      <rect x="18" y="22" width="54" height="156" rx="18" fill="#141D38"/>
      <path d="M72,22 L72,102 L148,34 L148,22 Z" fill="#141D38"/>
      <path d="M72,108 L72,178 L148,178 L148,148 Z" fill="#141D38"/>
      <path d="M82,44 L82,96 L140,46 L140,32 Z" fill="url(#kig)"/>
      <path d="M82,112 L82,164 L140,162 L140,142 Z" fill="url(#kig)"/>
      <circle cx="150" cy="16" r="17" fill="#28F07A"/>
    </template>
  </svg>
</template>
