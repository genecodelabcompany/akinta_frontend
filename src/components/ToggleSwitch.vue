<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()
</script>

<template>
  <button
    type="button"
    :class="['toggle-wrap', props.modelValue ? 'on' : '']"
    @click="emit('update:modelValue', !props.modelValue)"
  >
    <span class="toggle-thumb" />
  </button>
</template>
