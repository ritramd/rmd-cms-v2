<script setup lang="ts">
// Figma: Frame 31 machine telemetry summary on Planogram (1097:24657) + legacy detail.vue.
import AppIcon from '@/components/ui/AppIcon.vue'
import type { PlanogramMachineMeta } from '@/types/planogram'

defineProps<{
  meta: PlanogramMachineMeta | null
  loading?: boolean
}>()
</script>

<template>
  <section
    aria-label="Informasi Mesin"
    class="rounded-2xl border border-primary/15 bg-primary/[0.08] px-6 py-5 font-inter text-ink-heading"
  >
    <div
      v-if="loading"
      class="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-6 animate-pulse"
    >
      <div class="h-4 w-16 rounded bg-primary/20" />
      <div class="hidden h-6 w-px bg-line-strong sm:block" />
      <div class="h-4 w-56 rounded bg-primary/20" />
      <div class="hidden h-6 w-px bg-line-strong sm:block" />
      <div class="h-4 w-52 rounded bg-primary/20" />
    </div>

    <div
      v-else
      class="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs tracking-wide"
    >
      <!-- Temperature -->
      <div class="flex items-center gap-2 font-bold text-ink-strong">
        <AppIcon name="thermometer" class="size-5 shrink-0 text-ink-heading" />
        <span class="text-sm">{{ meta?.temperature ?? '-' }}</span>
      </div>

      <span class="hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />

      <!-- Last temperature check -->
      <div class="flex items-center gap-2">
        <AppIcon name="line-rotate-ccw" class="size-4 shrink-0 text-ink-heading" />
        <span class="font-semibold uppercase text-ink-muted">Pengecekan suhu terakhir:</span>
        <span class="font-bold text-ink-strong tabular-nums">{{ meta?.last_temperature_check ?? '-' }}</span>
      </div>

      <span class="hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />

      <!-- Last online -->
      <div class="flex items-center gap-2">
        <svg
          class="size-4 shrink-0 text-ink-heading"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 18h.01M8.5 14.5a5 5 0 0 1 7 0M5 11a10 10 0 0 1 14 0M1.5 7.5a15 15 0 0 1 21 0"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="font-semibold uppercase text-ink-muted">Terakhir online:</span>
        <span class="font-bold text-ink-strong tabular-nums">{{ meta?.last_online ?? '-' }}</span>
      </div>
    </div>
  </section>
</template>
