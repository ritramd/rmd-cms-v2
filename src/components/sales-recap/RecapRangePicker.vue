<script setup lang="ts">
// Date range shared by the three recap tabs: v1's presets, then the two date fields.
import { computed } from 'vue'
import DateField from '@/components/sales/DateField.vue'
import { RECAP_PRESETS } from '@/utils/salesRecap'

const startDate = defineModel<string>('startDate', { required: true })
const endDate = defineModel<string>('endDate', { required: true })

const emit = defineEmits<{ preset: [key: string] }>()

const activePreset = computed(
  () =>
    RECAP_PRESETS.find((preset) => {
      const [start, end] = preset.range()
      return start === startDate.value && end === endDate.value
    })?.key,
)

function apply(preset: (typeof RECAP_PRESETS)[number]) {
  ;[startDate.value, endDate.value] = preset.range()
  emit('preset', preset.key)
}
</script>

<template>
  <div class="flex min-w-0 flex-1 flex-col gap-4" data-tour="recap-period">
    <!-- Scrolls sideways inside itself on phones, up to the screen edges. -->
    <div
      role="group"
      aria-label="Pilihan rentang tanggal"
      class="flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 md:flex-wrap"
    >
      <button
        v-for="preset in RECAP_PRESETS"
        :key="preset.key"
        type="button"
        :aria-pressed="activePreset === preset.key"
        class="min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover lg:min-h-9"
        :class="
          activePreset === preset.key
            ? 'border-selected-accent bg-selected-bg text-selected-text'
            : 'border-line bg-surface text-ink hover:bg-surface-muted'
        "
        @click="apply(preset)"
      >
        {{ preset.label }}
      </button>
    </div>
    <div class="grid grid-cols-2 gap-3 md:flex md:items-end md:gap-6">
      <DateField v-model="startDate" label="Tanggal Awal" :max="endDate || undefined" />
      <DateField v-model="endDate" label="Tanggal Akhir" :min="startDate || undefined" />
      <slot />
    </div>
  </div>
</template>
