<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import AppIcon from './AppIcon.vue'
import { copyToClipboard } from '@/utils/clipboard'

/**
 * Copy-to-clipboard button with real feedback.
 *
 * The previous inline handler (`navigator.clipboard.writeText(text)`) had no
 * fallback and no result handling, so on non-secure origins it silently did
 * nothing. This surfaces the outcome: idle → "Copied!" → idle, or an explicit
 * instruction when the browser blocks clipboard access.
 */
const props = withDefaults(
  defineProps<{ text: string; label?: string; small?: boolean; iconOnly?: boolean }>(),
  { label: 'Copy', small: true, iconOnly: false },
)

const state = ref<'idle' | 'ok' | 'error'>('idle')
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  const ok = await copyToClipboard(props.text)
  state.value = ok ? 'ok' : 'error'
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { state.value = 'idle' }, ok ? 1800 : 4000)
}

onBeforeUnmount(() => { if (timer) clearTimeout(timer) })
</script>

<template>
  <button
    type="button"
    class="btn copy-btn"
    :class="{
      'btn-sm': small && !iconOnly,
      'copy-btn--icon': iconOnly,
      'copy-btn--ok': state === 'ok',
      'copy-btn--err': state === 'error',
    }"
    :title="state === 'error'
      ? 'Your browser blocked clipboard access — select the text and press Ctrl/Cmd + C'
      : state === 'ok'
        ? 'Copied'
        : label"
    @click="copy"
  >
    <AppIcon :name="state === 'ok' ? 'check' : state === 'error' ? 'alert' : 'copy'" :size="iconOnly ? 13 : 14" />
    <span v-if="!iconOnly" aria-live="polite">
      {{ state === 'ok' ? 'Copied!' : state === 'error' ? 'Press Ctrl+C' : label }}
    </span>
  </button>
</template>

<style scoped>
.copy-btn--ok {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--green-50);
}
.copy-btn--err {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fef2f2;
}
.copy-btn--icon {
  width: 26px;
  height: 26px;
  padding: 0;
  display: grid;
  place-items: center;
  border-radius: var(--r-sm);
}
</style>
