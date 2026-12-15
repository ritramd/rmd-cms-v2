<script setup lang="ts">
// Status pill of an unsettled transaction (v1 shows the raw transaction_status). Pill style from StatusBadge.
import { computed } from 'vue'

const props = defineProps<{
  status: string | null
}>()

type Tone = 'busy' | 'failed' | 'neutral'
const STATUSES: Record<string, { label: string; tone: Tone }> = {
  initiated: { label: 'Dimulai', tone: 'busy' },
  pending: { label: 'Menunggu', tone: 'busy' },
  expire: { label: 'Kedaluwarsa', tone: 'failed' },
  failure: { label: 'Gagal', tone: 'failed' },
  failed: { label: 'Gagal', tone: 'failed' },
  deny: { label: 'Ditolak', tone: 'failed' },
  cancel: { label: 'Dibatalkan', tone: 'failed' },
  refund: { label: 'Refund', tone: 'neutral' },
}
const TONES: Record<Tone, string> = {
  busy: 'bg-info-bg text-info-text',
  failed: 'bg-offline-bg text-offline-text',
  neutral: 'bg-neutral-bg text-neutral-text',
}

const info = computed(() => STATUSES[props.status ?? ''] ?? { label: props.status || '-', tone: 'neutral' as Tone })
</script>

<template>
  <span class="inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap" :class="TONES[info.tone]">
    {{ info.label }}
  </span>
</template>
