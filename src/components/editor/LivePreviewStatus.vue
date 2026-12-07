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
      :class="draft ? 'bg-amber-400' : 'bg-emerald-400'"
    />
    <span class="relative inline-flex size-2 rounded-full" :class="draft ? 'bg-amber-500' : 'bg-emerald-500'" />
  </span>
  <div class="flex min-w-0 items-center gap-1 text-xs text-[#4b5563]">
    <span class="shrink-0 font-medium">{{ draft ? 'Draft Preview:' : 'Live Preview:' }}</span>
    <span class="truncate font-bold text-[#111827]" :title="machineLabel">{{ machineLabel }}</span>
  </div>
</template>
