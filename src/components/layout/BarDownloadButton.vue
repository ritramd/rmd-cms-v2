<script setup lang="ts">
// Phones: "Download" as an icon in the page bar, as on Vending Sales detail (1097:61085).
import downloadIcon from '@/assets/sales/download.svg'
import TintedIcon from '@/components/ui/TintedIcon.vue'

defineProps<{
  busy?: boolean
}>()

defineEmits<{ click: [] }>()
</script>

<template>
  <button
    type="button"
    :aria-label="busy ? 'Mengunduh…' : 'Download'"
    data-tour="page-download"
    class="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-50"
    :disabled="busy"
    @click="$emit('click')"
  >
    <TintedIcon :src="downloadIcon" color="bg-action" class="size-[18px]" />
  </button>
</template>
