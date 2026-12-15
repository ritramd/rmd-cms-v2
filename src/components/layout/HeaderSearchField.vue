<script setup lang="ts">
// Figma: bordered search on the compact page header (1097:22028); full width under the bar on phones (1097:60219).
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps<{
  placeholder: string
}>()

defineEmits<{
  /** Enter in the field. */
  submit: [query: string]
}>()

const search = defineModel<string>({ default: '' })
</script>

<template>
  <label class="relative block">
    <span class="sr-only">{{ placeholder }}</span>
    <AppIcon name="search-sm" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
    <input
      v-model="search"
      type="search"
      :placeholder="placeholder"
      class="w-full rounded-lg border border-control-border bg-surface py-[9px] pr-3 pl-9 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
      @keydown.enter="$emit('submit', search)"
    />
  </label>
</template>
