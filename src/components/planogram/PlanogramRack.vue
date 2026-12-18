<script setup lang="ts">
// The planogram as it stands in the machine: the rack of Draft Planogram, with stock and without dragging.
import { computed, ref } from 'vue'
import SlotRack from '@/components/planogram-template/SlotRack.vue'
import type { PlanogramItem } from '@/types/planogram'
import type { RackTile } from '@/types/planogramTemplate'
import { planogramRackTiles } from '@/utils/planogram'
import PlanogramActionSheet from './PlanogramActionSheet.vue'

const props = defineProps<{
  items: PlanogramItem[]
  /** Only some of the slots are listed, so the missing ones aren't empty. */
  filtered?: boolean
  loading?: boolean
  error?: string | null
  emptyText: string
  editable?: boolean
  /** Shelves of this type (null: 10 slots a shelf). */
  machineType: string | null
}>()

defineEmits<{
  retry: []
  detail: [item: PlanogramItem]
  edit: [item: PlanogramItem]
  delete: [item: PlanogramItem]
}>()

const tiles = computed<RackTile[]>(() => planogramRackTiles(props.items, !props.filtered, props.machineType))

const actionItem = ref<PlanogramItem | null>(null)
function pick(key: number) {
  actionItem.value = props.items.find((item) => item.id === key) ?? null
}
</script>

<template>
  <section class="rounded-2xl border border-line/80 bg-surface p-3 font-inter shadow-card md:p-5" :aria-busy="loading">
    <div v-if="error" role="alert" class="py-12 text-center text-sm text-ink">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !items.length" class="flex flex-col gap-3">
      <div v-for="i in 4" :key="i" class="h-40 animate-pulse rounded-xl bg-surface-muted" />
    </div>
    <p v-else-if="!items.length" class="py-12 text-center text-sm text-ink">{{ emptyText }}</p>
    <SlotRack v-else :tiles="tiles" :machine-type="machineType" view-only @pick="pick" />

    <PlanogramActionSheet
      v-model:item="actionItem"
      :editable="editable"
      @detail="$emit('detail', $event)"
      @edit="$emit('edit', $event)"
      @delete="$emit('delete', $event)"
    />
  </section>
</template>
