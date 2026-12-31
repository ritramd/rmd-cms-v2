<script setup lang="ts">
// Figma: Live Preview floating label (1097:12341 fullscreen, 1097:21749 standard): pulsing dot + machine name.
defineProps<{
  draft: boolean
  machineLabel: string
}>()
</script>

<template>
  <span class="relative flex size-2 shrink-0">
    <span
      class="absolute inline-flex size-full animate-ping rounded-full opacity-75"
      :class="draft ? 'mark-warning' : 'mark-online'"
    />
    <span class="relative inline-flex size-2 rounded-full" :class="draft ? 'mark-warning' : 'mark-online'" />
  </span>
  <div class="flex min-w-0 items-center gap-1 text-xs text-ink">
    <span class="shrink-0 font-medium">{{ draft ? 'Draft Preview:' : 'Vending Preview:' }}</span>
    <span class="truncate font-bold text-ink-black" :title="machineLabel">{{ machineLabel }}</span>
  </div>
</template>
