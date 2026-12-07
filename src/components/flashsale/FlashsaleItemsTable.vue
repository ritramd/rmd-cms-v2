<script setup lang="ts">
// Figma: Daftar Produk Table Container on Flashsale (1097:22366 / 1097:22044), with v1's columns
// (pages/flashsale/kelola-[machine].vue): product, price, discount, period, hours, days, status switch, delete.
import { computed } from 'vue'
import ProductPagination from '@/components/products/ProductPagination.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import { storageUrl } from '@/config/env'
import type { FlashsaleItem } from '@/types/flashsale'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  items: FlashsaleItem[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  /** A search is applied, so "no rows" means no match. */
  filtered?: boolean
  /** Rows whose status change is in flight. */
  statusBusyIds?: number[]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
const selectedIds = defineModel<number[]>('selectedIds', { required: true })

const emit = defineEmits<{
  retry: []
  toggleStatus: [item: FlashsaleItem, active: boolean]
  delete: [ids: number[]]
}>()

const pageSizes = [10, 25, 50, 100]
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)
const summary = computed(() => {
  const count = props.items.length
  if (!count) return ''
  return `Menampilkan ${firstIndex.value}–${firstIndex.value + count - 1} dari ${props.total} produk flashsale`
})

const allSelected = computed(() => props.items.length > 0 && props.items.every((i) => selectedIds.value.includes(i.id)))
const someSelected = computed(() => !allSelected.value && props.items.some((i) => selectedIds.value.includes(i.id)))

function toggleAll(checked: boolean) {
  const ids = props.items.map((i) => i.id)
  selectedIds.value = checked
    ? Array.from(new Set([...selectedIds.value, ...ids]))
    : selectedIds.value.filter((id) => !ids.includes(id))
}

function toggleOne(id: number, checked: boolean) {
  selectedIds.value = checked ? [...selectedIds.value, id] : selectedIds.value.filter((x) => x !== id)
}

const columns = [
  { label: '', width: 'w-14', class: 'pl-8' },
  { label: 'NO', width: 'w-14', class: '' },
  { label: 'PRODUK', width: 'w-[24%]' },
  { label: 'HARGA', width: 'w-32' },
  { label: 'DISKON', width: 'w-24' },
  { label: 'PERIODE', width: 'w-48' },
  { label: 'JAM', width: 'w-32' },
  { label: 'HARI', width: 'w-[16%]' },
  { label: 'STATUS', width: 'w-36' },
  { label: 'HAPUS', width: 'w-24', class: 'pr-8 text-center' },
]
</script>

<template>
  <section class="overflow-clip rounded-3xl border border-line bg-surface font-inter shadow-[0_2px_4px_rgb(0_0_0/0.02),0_1px_2px_rgb(0_0_0/0.03)]">
    <!-- Table utility row (1097:22384) -->
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-surface-muted px-8 py-6">
      <label class="flex items-center gap-4 text-sm text-ink-soft">
        Show
        <span class="relative">
          <select
            v-model.number="pageSize"
            class="h-[30px] min-w-11 cursor-pointer appearance-none rounded-lg border border-line bg-surface-muted pr-5 pl-[5px] text-sm text-ink-navy"
          >
            <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
          </select>
          <AppIcon name="line-chevron-down" class="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2" />
        </span>
        entries
      </label>

      <button
        v-if="selectedIds.length"
        type="button"
        class="inline-flex items-center gap-2 rounded-xl bg-danger px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-danger-strong cursor-pointer"
        @click="emit('delete', [...selectedIds])"
      >
        <AppIcon name="line-trash" class="size-4" />
        Hapus {{ selectedIds.length }} terpilih
      </button>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[1180px] table-fixed text-left">
        <colgroup>
          <col v-for="(col, i) in columns" :key="i" :class="col.width" />
        </colgroup>
        <thead class="bg-surface-muted/50">
          <tr class="border-b border-line">
            <th
              v-for="(col, i) in columns"
              :key="i"
              scope="col"
              class="px-4 py-5 text-[11px] font-normal tracking-[1.1px] whitespace-nowrap text-ink-subtle uppercase"
              :class="col.class"
            >
              <AppCheckbox
                v-if="i === 0"
                label="Pilih semua flashsale di halaman ini"
                :model-value="allSelected"
                :indeterminate="someSelected"
                :disabled="loading || !!error || !items.length"
                @update:model-value="toggleAll"
              />
              <template v-else>{{ col.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody :aria-busy="loading">
          <template v-if="loading">
            <tr v-for="n in 5" :key="n" class="animate-pulse border-t border-surface-muted">
              <td v-for="(col, i) in columns" :key="i" class="px-4 py-6" :class="col.class">
                <div class="h-4 rounded bg-surface-muted" :class="i === 2 ? 'w-40' : 'w-3/4'" />
              </td>
            </tr>
          </template>
          <tr v-else-if="error">
            <td :colspan="columns.length" class="py-16 text-center text-sm text-danger-strong" role="alert">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-link hover:underline" @click="emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!items.length">
            <td :colspan="columns.length" class="py-16 text-center text-sm text-ink-soft">
              {{ filtered ? 'Tidak ada produk flashsale yang cocok dengan pencarian.' : 'Belum ada produk flashsale di mesin ini.' }}
            </td>
          </tr>
          <template v-else>
            <tr
              v-for="(item, i) in items"
              :key="item.id"
              class="border-t border-surface-muted text-sm transition-colors first:border-t-0 hover:bg-surface-muted/30"
              :class="selectedIds.includes(item.id) ? 'bg-primary-soft/30' : ''"
            >
              <td class="py-5 pr-4 pl-8">
                <AppCheckbox
                  :label="`Pilih ${item.product}`"
                  :model-value="selectedIds.includes(item.id)"
                  @update:model-value="toggleOne(item.id, $event)"
                />
              </td>
              <td class="px-4 py-5 text-ink-subtle">{{ firstIndex + i }}</td>
              <td class="px-4 py-5">
                <div class="flex items-center gap-3">
                  <div class="flex size-12 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface p-1 shadow-xs">
                    <img
                      v-if="item.photo"
                      :src="storageUrl(item.photo) ?? undefined"
                      :alt="item.product"
                      class="size-full object-contain"
                      loading="lazy"
                    />
                    <AppIcon v-else name="package" class="size-5 text-ink-placeholder" />
                  </div>
                  <p class="min-w-0 truncate font-medium text-ink-navy" :title="item.product">{{ item.product }}</p>
                </div>
              </td>
              <td class="px-4 py-5 whitespace-nowrap text-ink-navy">{{ formatRupiah(item.price) }}</td>
              <td class="px-4 py-5 font-semibold text-ink-navy">{{ item.amount }}%</td>
              <td class="px-4 py-5 whitespace-nowrap text-ink-gray">{{ item.start_date }} – {{ item.end_date }}</td>
              <td class="px-4 py-5 whitespace-nowrap text-ink-gray">{{ item.start_hour }} – {{ item.end_hour }}</td>
              <td class="px-4 py-5 text-ink-gray">
                <p class="line-clamp-2" :title="item.days">{{ item.days || '-' }}</p>
              </td>
              <td class="px-4 py-5">
                <span class="inline-flex items-center gap-2">
                  <AppSwitch
                    :model-value="item.status === 'scheduled'"
                    :label="`Status flashsale ${item.product}`"
                    :disabled="statusBusyIds?.includes(item.id)"
                    @update:model-value="emit('toggleStatus', item, $event)"
                  />
                  <span :class="item.status === 'scheduled' ? 'text-ink' : 'text-ink-placeholder'">
                    {{ item.status === 'scheduled' ? 'Aktif' : 'Non Aktif' }}
                  </span>
                </span>
              </td>
              <td class="py-5 pr-8 pl-4 text-center">
                <button
                  type="button"
                  class="inline-flex size-9 items-center justify-center rounded-xl text-danger transition-colors hover:bg-danger-soft cursor-pointer"
                  :aria-label="`Hapus flashsale ${item.product}`"
                  @click="emit('delete', [item.id])"
                >
                  <AppIcon name="line-trash" class="size-4" />
                </button>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Footer pagination (1097:22416) -->
    <div class="flex flex-wrap items-center justify-between gap-4 bg-surface-muted/20 px-8 py-6">
      <p class="text-xs text-ink-soft">{{ loading || error ? '' : summary }}</p>
      <ProductPagination v-if="!loading && !error && totalPages > 1" v-model:page="page" :total-pages="totalPages" />
    </div>
  </section>
</template>
