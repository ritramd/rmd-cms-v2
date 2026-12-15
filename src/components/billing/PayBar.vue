<script setup lang="ts">
// Figma mobile: "Bayar Sekarang" with the total, pinned to the bottom of the screen (1097:74475). Phones only:
// on wider screens the summary card has the button. Its own height is reserved in the page.
import { formatRupiah } from '@/utils/format'

defineProps<{
  total: number
  disabled?: boolean
  /** Shown instead while a payment is being set up or confirmed. */
  busyLabel?: string | null
}>()

defineEmits<{ pay: [] }>()
</script>

<template>
  <div class="h-20 md:hidden" aria-hidden="true" />
  <div
    class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
  >
    <button
      type="button"
      :disabled="disabled || !!busyLabel"
      class="flex min-h-12 w-full items-center justify-between gap-4 rounded-xl bg-action px-5 text-sm font-bold text-white shadow-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:opacity-50"
      @click="$emit('pay')"
    >
      <template v-if="busyLabel">{{ busyLabel }}</template>
      <template v-else>
        <span>Bayar Sekarang</span>
        <span class="tabular-nums">{{ formatRupiah(total) }}</span>
      </template>
    </button>
  </div>
</template>
