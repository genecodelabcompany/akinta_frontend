<script setup lang="ts">
withDefaults(defineProps<{
  size?: number
  variant?: 'default' | 'white'
  showTagline?: boolean
  iconOnly?: boolean
}>(), {
  size: 38,
  variant: 'default',
  showTagline: false,
  iconOnly: false,
})
</script>

<template>
  <div class="kinta-logo" :data-variant="variant">
    <!-- Icon -->
    <svg
      :width="size"
      :height="size"
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style="flex:0 0 auto"
    >
      <defs>
        <linearGradient id="klg" x1="5%" y1="0%" x2="95%" y2="100%">
          <stop offset="0%" stop-color="#28F07A"/>
          <stop offset="100%" stop-color="#0CB56A"/>
        </linearGradient>
        <linearGradient id="klg-w" x1="5%" y1="0%" x2="95%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,255,255,1)"/>
          <stop offset="100%" stop-color="rgba(255,255,255,0.75)"/>
        </linearGradient>
      </defs>

      <!-- Navy stem -->
      <rect x="18" y="22" width="54" height="156" rx="18"
            :fill="variant==='white' ? 'rgba(255,255,255,0.95)' : '#141D38'"/>
      <!-- Navy upper arm -->
      <path d="M72,22 L72,102 L148,34 L148,22 Z"
            :fill="variant==='white' ? 'rgba(255,255,255,0.95)' : '#141D38'"/>
      <!-- Navy lower arm -->
      <path d="M72,108 L72,178 L148,178 L148,148 Z"
            :fill="variant==='white' ? 'rgba(255,255,255,0.95)' : '#141D38'"/>
      <!-- Green upper diagonal -->
      <path d="M82,44 L82,96 L140,46 L140,32 Z"
            :fill="variant==='white' ? 'url(#klg-w)' : 'url(#klg)'"/>
      <!-- Green lower diagonal -->
      <path d="M82,112 L82,164 L140,162 L140,142 Z"
            :fill="variant==='white' ? 'url(#klg-w)' : 'url(#klg)'"/>
      <!-- Green dot -->
      <circle cx="150" cy="16" r="17"
              :fill="variant==='white' ? 'rgba(255,255,255,0.95)' : '#28F07A'"/>
    </svg>

    <!-- Wordmark -->
    <div v-if="!iconOnly" class="wordmark">
      <span class="word" :style="variant==='white' ? 'color:#fff' : ''">KINTA</span>
      <span v-if="showTagline" class="tagline">Trade. Pay. Deliver. Grow.</span>
    </div>
  </div>
</template>

<style scoped>
.kinta-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}
.wordmark {
  display: flex;
  flex-direction: column;
  line-height: 1;
}
.word {
  font-family: var(--font-head);
  font-weight: 800;
  font-size: 22px;
  color: var(--ink);
  letter-spacing: .03em;
  line-height: 1;
}
.tagline {
  font-size: 11px;
  font-weight: 600;
  color: #0CB56A;
  letter-spacing: .03em;
  margin-top: 3px;
}
</style>
