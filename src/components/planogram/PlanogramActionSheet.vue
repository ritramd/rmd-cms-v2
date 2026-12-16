<script setup lang="ts">
// Figma mobile: the sheet behind ⋮ (1097:66183); also opened by a slot on the rack.
import { computed } from 'vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import type { PlanogramItem } from '@/types/planogram'
import type { SheetAction } from '@/types/ui'

const props = defineProps<{ editable?: boolean }>()

const emit = defineEmits<{
  detail: [item: PlanogramItem]
  edit: [item: PlanogramItem]
  delete: [item: PlanogramItem]
}>()

/** The slot the sheet is about; null while closed. */
const item = defineModel<PlanogramItem | null>('item', { required: true })

const actions = computed<SheetAction[]>(() => [
  { key: 'detail', label: 'Lihat Detail', icon: 'eye' },
  ...(props.editable
    ? ([
        { key: 'edit', label: 'Ubah', icon: 'line-pencil' },
        { key: 'delete', label: 'Hapus', icon: 'line-trash', danger: true },
      ] satisfies SheetAction[])
    : []),
])

function runAction(key: string) {
  if (!item.value) return
  if (key === 'detail') emit('detail', item.value)
  else if (key === 'edit') emit('edit', item.value)
  else emit('delete', item.value)
}
</script>

<template>
  <ActionSheet
    :open="item !== null"
    :title="item?.product ?? ''"
    :subtitle="item ? `Slot ${item.slot} · ${item.sku}` : undefined"
    :actions="actions"
    @close="item = null"
    @select="runAction"
  />
</template>
