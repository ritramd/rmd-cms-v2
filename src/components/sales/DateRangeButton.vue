<script setup lang="ts">
// Phones: the "Pilih Tanggal" button of the Penjualan pages (1097:61085); it opens the Pilih Tanggal sheet.
import { computed, ref, watch } from 'vue'
import calendarIcon from '@/assets/sales/calendar.svg'
import DateRangeSheet from '@/components/sales/DateRangeSheet.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { openDateRange } from '@/utils/format'

/** YYYY-MM-DD, or '' when empty. */
const startDate = defineModel<string>('startDate', { required: true })
const endDate = defineModel<string>('endDate', { required: true })

const open = ref(false)
const { isMobile } = useBreakpoint()
// Left open on a narrow screen, the sheet would pop up again on the way back.
watch(isMobile, (mobile) => !mobile && (open.value = false))

const periodText = computed(() => openDateRange(startDate.value, endDate.value))

function apply(start: string, end: string) {
  startDate.value = start
  endDate.value = end
}
</script>

<template>
  <button
    type="button"
    class="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-action-hover"
    :class="periodText ? 'font-semibold text-ink-black' : 'text-ink'"
    @click="open = true"
  >
    <img :src="calendarIcon" alt="" />
    <span class="block truncate first-letter:uppercase">{{ periodText ?? 'Pilih Tanggal' }}</span>
  </button>
  <DateRangeSheet :open="open" :start-date="startDate" :end-date="endDate" @close="open = false" @apply="apply" />
</template>
