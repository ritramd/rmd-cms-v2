<script setup lang="ts">
// Summary figure above the recaps (v1 components/sales-recap/stat-card). Not in Figma; card tokens as the
// dashboard cards.
defineProps<{
  label: string
  value: string
  /** One line that puts the figure in context. */
  hint?: string
  /** The hint asks for attention (machines without sales). */
  warn?: boolean
}>()
</script>

<template>
  <div
    class="flex min-w-0 flex-col gap-1 rounded-2xl border border-line-faint/50 bg-surface px-4 py-4 font-inter shadow-card md:px-6 md:py-5"
  >
    <span class="text-xs font-medium text-ink-muted">{{ label }}</span>
    <span class="text-lg font-bold break-words text-ink-strong md:text-xl">{{ value }}</span>
    <span v-if="hint" class="text-xs" :class="warn ? 'text-warning-strong' : 'text-ink-muted'">{{ hint }}</span>
  </div>
</template>
