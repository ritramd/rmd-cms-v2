<script setup lang="ts">
// Title of a recap table with its "Unduh Excel" button (v1 components/sales-recap/detail-header).
import { onBeforeUnmount, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps<{
  title: string
  subtitle: string
  /** Saves the rows below as Excel. */
  download: () => Promise<void>
  disabled?: boolean
}>()

const LABELS = { idle: 'Unduh Excel', busy: 'Memproses…', done: 'Terunduh', failed: 'Gagal, coba lagi' }
const state = ref<keyof typeof LABELS>('idle')
let timer = 0

async function run() {
  clearTimeout(timer)
  state.value = 'busy'
  try {
    await props.download()
    state.value = 'done'
    timer = window.setTimeout(() => (state.value = 'idle'), 2500)
  } catch {
    state.value = 'failed'
  }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="flex scroll-mt-20 items-start justify-between gap-3 font-inter">
    <div class="min-w-0">
      <h2 class="text-base font-semibold text-ink-black">{{ title }}</h2>
      <p class="mt-0.5 text-sm text-ink">{{ subtitle }}</p>
    </div>
    <AppButton
      data-tour="page-download"
      class="shrink-0 max-lg:min-h-11"
      :disabled="disabled || state === 'busy'"
      @click="run"
    >
      <span aria-live="polite">{{ LABELS[state] }}</span>
    </AppButton>
  </div>
</template>
