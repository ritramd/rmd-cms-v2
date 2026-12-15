<script setup lang="ts">
// Figma mobile: the active filter under the page bar (1097:60219) — "Filter: 1–30 Apr 2026" and ✕.
import closeIcon from '@/assets/icons/close.svg'
import TintedIcon from './TintedIcon.vue'

defineProps<{
  text: string
}>()

defineEmits<{
  clear: []
}>()
</script>

<template>
  <div class="relative flex min-h-11 items-center justify-center bg-primary-soft px-12">
    <p class="text-center text-xs font-semibold text-primary-hover">{{ text }}</p>
    <button
      type="button"
      aria-label="Hapus filter"
      class="absolute inset-y-0 right-0 flex w-12 items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      @click="$emit('clear')"
    >
      <TintedIcon :src="closeIcon" color="bg-primary-hover" class="size-4" />
    </button>
  </div>
</template>
