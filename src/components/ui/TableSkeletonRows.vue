<script setup lang="ts">
// Placeholder rows while a table loads: one pulsing bar per cell, so the table keeps its shape.
withDefaults(
  defineProps<{
    columns: number
    rows?: number
  }>(),
  { rows: 5 },
)

// Varied widths read as text rather than a solid block.
const WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6']
</script>

<template>
  <tr v-for="row in rows" :key="row" class="animate-pulse" aria-hidden="true">
    <td v-for="col in columns" :key="col" class="px-4 py-5">
      <div class="h-4 rounded bg-surface-muted" :class="WIDTHS[(row + col) % WIDTHS.length]" />
    </td>
  </tr>
</template>
