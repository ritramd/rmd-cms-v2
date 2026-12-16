<script setup lang="ts">
// Figma: Planogram table row (6.1, 1097:24722) + legacy components/kelola-vending/planogram.vue stock colors.
import { computed, ref, watch } from 'vue'
import EditButton from '@/components/products/EditButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { storageUrl } from '@/config/env'
import type { PlanogramItem } from '@/types/planogram'
import { formatRupiah } from '@/utils/format'
import { machinePrice, planogramStockLevel } from '@/utils/planogram'

const props = withDefaults(
  defineProps<{
    index: number
    item: PlanogramItem
    editable?: boolean
  }>(),
  { editable: true },
)

defineEmits<{
  detail: [item: PlanogramItem]
  edit: [item: PlanogramItem]
  delete: [item: PlanogramItem]
}>()

const imageError = ref(false)
watch(
  () => props.item.photo,
  () => {
    imageError.value = false
  },
)

const photoUrl = computed(() => (imageError.value ? null : storageUrl(props.item.photo)))

const STOCK_PILL = {
  empty: 'bg-critical-accent text-white',
  low: 'bg-critical-bg text-critical-text',
  mid: 'bg-warning-bg text-warning-text',
  high: 'bg-online-bg text-online-text',
}
const stockPillClass = computed(() => STOCK_PILL[planogramStockLevel(props.item)])
</script>

<template>
  <tr class="border-t border-line font-inter text-sm transition-colors first:border-t-0 hover:bg-canvas">
    <td class="px-3 py-4 align-middle text-ink tabular-nums">{{ index }}</td>

    <td class="px-3 py-4 align-middle">
      <button
        type="button"
        class="mx-auto flex size-[52px] items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-muted p-1 shadow-xs transition-transform hover:scale-105 cursor-pointer"
        :title="`Lihat detail ${item.product}`"
        @click="$emit('detail', item)"
      >
        <img
          v-if="photoUrl"
          :src="photoUrl"
          :alt="item.product"
          class="size-full object-contain"
          loading="lazy"
          @error="imageError = true"
        />
        <AppIcon v-else name="package" class="size-6 text-ink" />
      </button>
    </td>

    <td class="max-w-0 px-3 py-4 align-middle">
      <span class="block line-clamp-2 font-medium text-ink-black" :title="item.product">
        {{ item.product }}
      </span>
      <span class="mt-0.5 block truncate font-mono text-xs text-ink 2xl:hidden" :title="item.sku">{{ item.sku }}</span>
    </td>

    <td class="max-w-0 px-3 py-4 align-middle max-2xl:hidden font-mono text-ink">
      <span class="block truncate" :title="item.sku">{{ item.sku }}</span>
    </td>

    <td class="px-3 py-4 align-middle text-center">
      <span
        class="inline-flex min-w-[44px] items-center justify-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums"
        :class="stockPillClass"
      >
        {{ item.stock }}
      </span>
    </td>

    <td class="px-3 py-4 align-middle text-center text-ink-black tabular-nums">{{ item.slot }}</td>
    <td class="px-3 py-4 align-middle text-center text-ink-black tabular-nums">{{ item.capacity }}</td>
    <td class="px-3 py-4 align-middle whitespace-nowrap text-ink-black tabular-nums">{{ formatRupiah(item.price) }}</td>
    <td class="px-3 py-4 align-middle whitespace-nowrap text-ink-black tabular-nums">{{ item.promo_price > 0 ? formatRupiah(item.promo_price) : '-' }}</td>
    <td class="px-3 py-4 align-middle font-bold whitespace-nowrap text-ink-black tabular-nums">{{ formatRupiah(machinePrice(item)) }}</td>

    <td class="px-3 py-4 align-middle">
      <div class="flex items-center justify-end gap-2">
        <button
          type="button"
          :aria-label="`Detail ${item.product}`"
          :title="`Detail ${item.product}`"
          class="flex size-9 items-center justify-center rounded-xl bg-surface-muted text-ink shadow-hairline transition-colors hover:bg-action-hover/15 hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
          @click="$emit('detail', item)"
        >
          <AppIcon name="eye" class="size-4" />
        </button>

        <EditButton v-if="editable" :label="`Ubah ${item.product}`" @click="$emit('edit', item)" />

        <button
          v-if="editable"
          type="button"
          :aria-label="`Hapus ${item.product}`"
          :title="`Hapus ${item.product}`"
          class="flex size-9 items-center justify-center rounded-xl bg-critical-accent text-white shadow-hairline transition-colors hover:bg-critical-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-critical-accent"
          @click="$emit('delete', item)"
        >
          <AppIcon name="line-trash-active" class="size-4" />
        </button>
      </div>
    </td>
  </tr>
</template>
