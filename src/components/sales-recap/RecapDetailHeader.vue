<script setup lang="ts">
// Title of a recap table; its "Unduh PDF" and "Unduh Excel" buttons show beside the date filter (user, 2026-12-29).
import { inject, onActivated, onBeforeUnmount, onDeactivated, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { RECAP_DOWNLOAD_SLOT } from './downloadSlot'

const props = defineProps<{
  title: string
  subtitle: string
  /** Saves the rows below as Excel. */
  download: () => Promise<void>
  /** Saves the chart and the rows as PDF. */
  downloadPdf: () => Promise<void>
  disabled?: boolean
}>()

const slot = inject(RECAP_DOWNLOAD_SLOT)
// KeepAlive leaves teleported buttons behind, so a hidden tab takes its own away.
const active = ref(true)
onActivated(() => (active.value = true))
onDeactivated(() => (active.value = false))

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
  <div class="scroll-mt-20 font-inter">
    <h2 class="text-base font-semibold text-ink-black">{{ title }}</h2>
    <p class="mt-0.5 text-sm text-ink">{{ subtitle }}</p>
    <Teleport v-if="active && slot" :to="slot">
      <div data-tour="page-download" class="flex gap-2 font-inter">
        <AppButton
          v-for="(_, kind) in FILES"
          :key="kind"
          class="min-h-11 justify-center max-md:flex-1"
          :disabled="disabled || last?.state === 'busy'"
          @click="run(kind)"
        >
          <span aria-live="polite">{{ label(kind) }}</span>
        </AppButton>
      </div>
    </Teleport>
  </div>
</template>
