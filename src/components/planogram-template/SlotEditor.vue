<script setup lang="ts">
// Details of the slot picked on the rack: number, product, capacity and promo price, and what can be done with it.
// Beside the rack on wide screens, in a modal below that.
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IntegerField from '@/components/planogram-template/IntegerField.vue'
import { storageUrl } from '@/config/env'
import type { TemplateProduct, TemplateSlotRow } from '@/types/planogramTemplate'
import { formatRupiah } from '@/utils/format'

defineProps<{
  row: TemplateSlotRow
  product?: TemplateProduct
  error?: string
  /** What the reference machine has in this slot, when the template differs from it. */
  reference?: string | null
  /** Slots the reference machine has stay on the rack; they can only be emptied. */
  removable?: boolean
}>()

defineEmits<{
  update: [change: Partial<TemplateSlotRow>]
  pickProduct: []
  move: []
  duplicate: []
  clear: []
  remove: []
}>()
</script>

<template>
  <div class="flex flex-col gap-4 font-inter">
    <p v-if="error" role="alert" class="rounded-lg bg-critical-bg px-3 py-2 text-sm text-critical-text">{{ error }}</p>

    <div class="flex flex-col gap-1">
      <span class="text-xs text-ink">Produk</span>
      <button
        type="button"
        class="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-lg border border-control-border bg-surface px-3 py-1.5 text-left hover:border-selected-accent focus-visible:outline-2 focus-visible:outline-action-hover"
        :aria-label="`Produk slot ${row.slot ?? ''}: ${product?.name ?? 'belum dipilih'}`"
        @click="$emit('pickProduct')"
      >
        <img v-if="product?.photo" :src="storageUrl(product.photo) ?? ''" alt="" class="size-9 shrink-0 object-contain" />
        <span class="min-w-0 flex-1">
          <span class="line-clamp-2 text-sm break-words" :class="product ? 'text-ink-black' : 'text-ink'">{{ product?.name ?? 'Pilih produk' }}</span>
          <span v-if="product" class="block truncate text-xs text-ink">
            {{ product.sku || 'Tanpa SKU' }} · {{ formatRupiah(product.price) }}{{ product.outsideCatalogue ? ' · di luar katalog client' : '' }}
          </span>
        </span>
        <AppIcon name="line-chevron-down" class="size-4 shrink-0" />
      </button>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <IntegerField label="Kapasitas" :model-value="row.capacity" @update:model-value="$emit('update', { capacity: $event })" />
      <IntegerField label="Nomor slot" :model-value="row.slot" @update:model-value="$emit('update', { slot: $event })" />
      <IntegerField
        class="col-span-2"
        label="Harga promo (Rp)"
        grouped
        :model-value="row.promo_price"
        @update:model-value="$emit('update', { promo_price: $event })"
      />
    </div>

    <p v-if="reference" class="rounded-lg bg-warning-bg px-3 py-2 text-xs text-warning-text">{{ reference }}</p>

    <div class="flex flex-wrap gap-2 max-xl:*:flex-1 max-xl:*:justify-center">
      <AppButton v-if="product" @click="$emit('move')">Pindahkan</AppButton>
      <AppButton v-if="product" @click="$emit('duplicate')">Duplikat</AppButton>
      <AppButton v-if="product" @click="$emit('clear')">Kosongkan</AppButton>
      <AppButton v-if="removable" @click="$emit('remove')">Hapus slot</AppButton>
    </div>
  </div>
</template>
