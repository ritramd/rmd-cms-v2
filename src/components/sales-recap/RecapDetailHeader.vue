<script setup lang="ts">
// Title of a recap table with its "Unduh PDF" and "Unduh Excel" buttons (v1 components/sales-recap/detail-header).
import { onBeforeUnmount, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps<{
  title: string
  subtitle: string
  /** Saves the rows below as Excel. */
  download: () => Promise<void>
  /** Saves the chart and the rows as PDF. */
  downloadPdf: () => Promise<void>
  disabled?: boolean
}>()

const LABELS = { busy: 'Memproses…', done: 'Terunduh', failed: 'Gagal, coba lagi' }
const FILES = { pdf: 'Unduh PDF', excel: 'Unduh Excel' }
type FileKind = keyof typeof FILES
/** The last file asked for, and how it went. */
const last = ref<{ kind: FileKind; state: keyof typeof LABELS } | null>(null)
let timer = 0

const label = (kind: FileKind) => (last.value?.kind === kind ? LABELS[last.value.state] : FILES[kind])

async function run(kind: FileKind) {
  clearTimeout(timer)
  last.value = { kind, state: 'busy' }
  try {
    await (kind === 'pdf' ? props.downloadPdf() : props.download())
    last.value = { kind, state: 'done' }
    timer = window.setTimeout(() => (last.value = null), 2500)
  } catch {
    last.value = { kind, state: 'failed' }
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
    <div data-tour="page-download" class="flex shrink-0 gap-2 max-md:flex-col">
      <AppButton
        v-for="(_, kind) in FILES"
        :key="kind"
        class="justify-center max-lg:min-h-11"
        :disabled="disabled || last?.state === 'busy'"
        @click="run(kind)"
      >
        <span aria-live="polite">{{ label(kind) }}</span>
      </AppButton>
    </div>
  </div>
</template>
