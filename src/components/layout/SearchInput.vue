<script setup lang="ts">
// Figma: header search (1097:42284)
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps<{
  placeholder?: string
  label?: string
}>()

const query = defineModel<string>({ default: '' })
</script>

<template>
  <label class="relative block">
    <span class="sr-only">{{ label ?? placeholder }}</span>
    <AppIcon name="search" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
    <input
      v-model="query"
      type="search"
      :placeholder="placeholder"
      class="w-full rounded-2xl border border-control-border bg-surface py-3 pr-3 pl-10 text-sm text-ink-black shadow-card outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
    />
  </label>
</template>
