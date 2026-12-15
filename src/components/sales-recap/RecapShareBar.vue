<script setup lang="ts">
// Part of the total (v1 components/sales-recap/share-bar).
import { formatRecapPercent } from '@/utils/salesRecap'

defineProps<{
  /** 0–100 */
  percent: number
}>()
</script>

<template>
  <div class="flex min-w-0 items-center gap-2">
    <div class="h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-line-faint" aria-hidden="true">
      <!-- Small shares stay visible. -->
      <div
        class="h-full rounded-full bg-primary"
        :style="{ width: percent > 0 ? `${Math.min(Math.max(percent, 1.5), 100)}%` : '0' }"
      />
    </div>
    <span class="w-11 shrink-0 text-right text-xs text-ink tabular-nums">{{ formatRecapPercent(percent) }}</span>
  </div>
</template>
