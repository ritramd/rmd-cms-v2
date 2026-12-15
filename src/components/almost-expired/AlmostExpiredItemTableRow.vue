<script setup lang="ts">
// Figma: 7.11-D-Vending Sales-almost expired-detail (1097:30280, 1097:30431)
// Row in Almost Expired Item detail table: checkbox, thumbnail, price, shelf life, status switch (v1), edit.
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import { formatRupiah } from '@/utils/format'
import type { AlmostExpiredItem } from '@/types/almostExpired'

const props = defineProps<{
  item: AlmostExpiredItem
  index: number
  selected?: boolean
  /** The status change for this row is in flight. */
  statusBusy?: boolean
}>()

const emit = defineEmits<{
  'update:selected': [selected: boolean]
  edit: [item: AlmostExpiredItem]
  toggleStatus: [item: AlmostExpiredItem, active: boolean]
}>()

const readOnly = useReadOnly()

function onCheckboxChange(val: boolean) {
  emit('update:selected', val)
}
</script>

<template>
  <tr class="border-t border-[#f8fafc] transition-colors hover:bg-surface-muted/50 font-inter">
    <!-- Select checkbox -->
    <td v-if="!readOnly" class="w-16 px-6 py-4">
      <AppCheckbox
        :model-value="selected"
        :label="`Pilih item ${item.name}`"
        @update:model-value="onCheckboxChange"
      />
    </td>

    <!-- No -->
    <td class="w-14 px-4 py-4 text-sm font-normal text-ink-muted">
      {{ index }}
    </td>

    <!-- Photo -->
    <td class="w-20 px-4 py-4">
      <div class="size-[46px] overflow-hidden rounded-lg border border-line-soft bg-surface-muted p-1">
        <img
          v-if="item.photo"
          :src="item.photo"
          :alt="item.name"
          loading="lazy"
          class="size-full object-contain pointer-events-none"
        />
        <span v-else class="flex size-full items-center justify-center text-ink-placeholder" role="img" aria-label="Tanpa foto">
          <AppIcon name="package" class="size-5" />
        </span>
      </div>
    </td>

    <!-- Product Name -->
    <td class="min-w-[220px] px-6 py-4 text-sm font-normal text-ink">
      {{ item.name }}
    </td>

    <!-- Price -->
    <td class="w-36 px-6 py-4 text-sm font-normal text-ink whitespace-nowrap">
      {{ formatRupiah(item.price) }}
    </td>

    <!-- EXPIRED -->
    <td class="w-44 px-6 py-4 text-sm font-normal text-ink whitespace-nowrap">
      {{ item.expiredDays }} hari
    </td>

    <!-- STATUS -->
    <td class="w-32 px-6 py-4 text-sm font-normal text-ink">
      <span class="inline-flex items-center gap-2">
        <AppSwitch
          :model-value="item.status"
          :label="`Status diskon ${item.name}`"
          :disabled="readOnly || statusBusy"
          @update:model-value="emit('toggleStatus', item, $event)"
        />
        <span :class="item.status ? 'text-ink' : 'text-ink-placeholder'">{{ item.status ? 'Aktif' : 'Non Aktif' }}</span>
      </span>
    </td>

    <!-- Action: Edit Pencil button -->
    <td v-if="!readOnly" class="w-24 px-6 py-4 text-right">
      <button
        type="button"
        title="Edit Item"
        aria-label="Edit Item"
        class="inline-flex size-9 items-center justify-center rounded-xl bg-[#f7f9fc] text-ink-muted drop-shadow-xs transition hover:bg-surface-muted hover:text-ink-strong focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
        @click="emit('edit', item)"
      >
        <AppIcon name="line-pencil" class="size-4" />
      </button>
    </td>
  </tr>
</template>
