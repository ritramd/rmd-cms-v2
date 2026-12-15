<script setup lang="ts">
// The slots of a template, editable in place: a row per slot on wide screens, a card per slot below that
// (v1 pages/kelola-vending/draft-planogram/[id].vue table and cards).
import AppIcon from '@/components/ui/AppIcon.vue'
import IntegerField from '@/components/planogram-template/IntegerField.vue'
import { storageUrl } from '@/config/env'
import type { TemplateProduct, TemplateSlotRow } from '@/types/planogramTemplate'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  rows: TemplateSlotRow[]
  products: ReadonlyMap<number, TemplateProduct>
  /** By row key; only the errors to show. */
  errors: ReadonlyMap<number, string>
}>()

defineEmits<{
  update: [key: number, change: Partial<TemplateSlotRow>]
  pick: [key: number]
  duplicate: [key: number]
  remove: [key: number]
}>()

const productOf = (row: TemplateSlotRow) => (row.product_id ? props.products.get(row.product_id) : undefined)
const nameOf = (row: TemplateSlotRow, i: number) => (row.slot ? `slot ${row.slot}` : `baris ${i + 1}`)

/** Columns on wide screens; the header uses the same ones. */
const columns = 'xl:grid-cols-[5.5rem_minmax(0,1fr)_6.5rem_8.5rem_7rem_5.5rem]'
const iconButton =
  'flex size-11 items-center justify-center rounded-lg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary xl:size-10'
</script>

<template>
  <div class="font-inter">
    <div
      class="hidden gap-3 border-b border-line-faint px-4 pb-3 text-xs font-semibold text-ink-muted xl:grid"
      :class="columns"
      aria-hidden="true"
    >
      <span>Slot</span>
      <span>Produk</span>
      <span>Kapasitas</span>
      <span>Harga promo</span>
      <span>Harga normal</span>
      <span />
    </div>
    <ul aria-label="Slot template" class="divide-y divide-line-soft">
      <li
        v-for="(row, i) in rows"
        :key="row.key"
        :data-invalid-slot="errors.has(row.key) || undefined"
        class="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-end gap-x-3 gap-y-2 py-4 xl:items-center xl:px-4 xl:py-2"
        :class="[columns, errors.has(row.key) && 'bg-danger-soft/40 max-xl:-mx-4 max-xl:px-4']"
      >
        <IntegerField
          label="Nomor slot"
          :model-value="row.slot"
          :invalid="errors.has(row.key)"
          @update:model-value="$emit('update', row.key, { slot: $event })"
        />
        <button
          type="button"
          class="flex min-h-11 min-w-0 items-center gap-3 rounded-lg border border-line bg-surface px-3 py-1 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary max-md:order-1 max-md:col-span-3 xl:min-h-10"
          :aria-label="`Produk ${nameOf(row, i)}: ${productOf(row)?.name ?? 'belum dipilih'}`"
          @click="$emit('pick', row.key)"
        >
          <img
            v-if="productOf(row)?.photo"
            :src="storageUrl(productOf(row)?.photo) ?? ''"
            alt=""
            loading="lazy"
            class="size-8 shrink-0 object-contain"
          />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm" :class="productOf(row) ? 'text-ink-strong' : 'text-ink-muted'">
              {{ productOf(row)?.name ?? 'Pilih produk' }}
            </span>
            <span v-if="productOf(row)" class="block truncate text-xs text-ink-muted">
              {{ productOf(row)?.sku || 'Tanpa SKU' }}{{ productOf(row)?.outsideCatalogue ? ' · di luar katalog client' : '' }}
            </span>
          </span>
          <AppIcon name="line-chevron-down" class="size-4 shrink-0" />
        </button>
        <div class="flex justify-end max-md:col-span-2 xl:order-last">
          <button type="button" :class="iconButton" :aria-label="`Duplikat ${nameOf(row, i)}`" title="Duplikat" @click="$emit('duplicate', row.key)">
            <AppIcon name="line-copy" />
          </button>
          <button type="button" :class="iconButton" :aria-label="`Hapus ${nameOf(row, i)}`" title="Hapus" @click="$emit('remove', row.key)">
            <AppIcon name="line-trash" />
          </button>
        </div>
        <div class="col-span-3 grid grid-cols-3 items-end gap-3 max-md:order-2 xl:contents">
          <IntegerField
            label="Kapasitas"
            :model-value="row.capacity"
            @update:model-value="$emit('update', row.key, { capacity: $event })"
          />
          <IntegerField
            label="Harga promo"
            grouped
            :model-value="row.promo_price"
            @update:model-value="$emit('update', row.key, { promo_price: $event })"
          />
          <p class="flex min-w-0 flex-col gap-1 text-sm text-ink">
            <span class="text-xs text-ink-muted xl:hidden">Harga normal</span>
            <span class="truncate max-xl:flex max-xl:h-11 max-xl:items-center">
              {{ productOf(row) ? formatRupiah(productOf(row)?.price) : '-' }}
            </span>
          </p>
        </div>
        <p v-if="errors.has(row.key)" class="order-last col-span-full text-sm text-danger-strong">
          {{ errors.get(row.key) }}
        </p>
      </li>
    </ul>
  </div>
</template>
