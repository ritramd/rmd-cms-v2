<script setup lang="ts">
// Figma: Table Container on Atur Produk (1097:22044) — entries + category filter, table, pagination footer.
// Below lg (phones, tablets): the category filter and one card per product; tapping a card edits it.
import { computed } from 'vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CardList from '@/components/ui/CardList.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import { formatRupiah } from '@/utils/format'
import type { CatalogProduct, ProductCategory } from '@/types/product'
import ProductPagination from './ProductPagination.vue'
import ProductTableRow from './ProductTableRow.vue'

const props = defineProps<{
  products: CatalogProduct[]
  total: number
  totalPages: number
  categories: ProductCategory[]
  loading?: boolean
  error?: string | null
  /** A search or category filter is applied, so "no rows" means no match. */
  filtered?: boolean
}>()

defineEmits<{
  retry: []
  edit: [product: CatalogProduct]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
const categoryId = defineModel<number | null>('categoryId', { default: null })

const readOnly = useReadOnly()
const { isDesktop } = useBreakpoint()
/** LogFilterSelect works on strings; '' is every category. */
const categoryFilter = computed({
  get: () => (categoryId.value === null ? '' : String(categoryId.value)),
  set: (value: string) => (categoryId.value = value ? Number(value) : null),
})
const categoryOptions = computed(() => [
  { label: 'Semua kategori', value: '' },
  ...props.categories.map((c) => ({ label: c.category, value: String(c.id) })),
])
const pageSizes = [10, 25, 50, 100]
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)
const summary = computed(() => {
  if (!props.total) return 'No products'
  return `Showing ${firstIndex.value} to ${firstIndex.value + props.products.length - 1} of ${props.total} products`
})
const categoryName = computed(() => props.categories.find((c) => c.id === categoryId.value)?.category)

const COLUMNS = [
  { label: 'No', width: 'w-[8%]', class: 'text-left' },
  { label: 'Product', width: 'w-[28.5%]', class: 'text-left' },
  { label: 'SKU', width: 'w-[9%]', class: 'text-left' },
  { label: 'Display Name', width: 'w-[30%]', class: 'text-left' },
  { label: 'Price', width: 'w-[13.5%]', class: 'text-left' },
  { label: 'Action', width: 'w-[11%]', class: 'text-center' },
]
/** The last column only holds the edit button. */
const columns = computed(() => (readOnly.value ? COLUMNS.slice(0, -1) : COLUMNS))
const emptyText = computed(() => {
  if (props.filtered) return 'Tidak ada produk yang cocok.'
  return readOnly.value
    ? 'Belum ada produk.'
    : 'Belum ada produk. Klik Tambah Produk untuk menambahkan produk pertama.'
})
</script>

<template>
  <div v-if="!isDesktop" class="flex flex-col gap-4">
    <!-- Wrapped: LogFilterSelect sizes itself for a filter row, not a column. -->
    <div v-if="categories.length" class="flex"><LogFilterSelect v-model="categoryFilter" label="Kategori" :options="categoryOptions" /></div>
    <CardList
      v-model:page="page"
      v-model:page-size="pageSize"
      :items="products"
      :item-key="(product, i) => `${product.code}-${i}`"
      label="Daftar produk"
      :total="total"
      :total-pages="totalPages"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="$emit('retry')"
    >
      <template #default="{ item: product }">
        <component
          :is="readOnly ? 'div' : 'button'"
          :type="readOnly ? undefined : 'button'"
          class="flex w-full items-center gap-3 p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover"
          :aria-label="readOnly ? undefined : `Ubah ${product.name}`"
          @click="!readOnly && $emit('edit', product)"
        >
          <span class="flex size-14 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface p-[5px]">
            <img v-if="product.image" :src="product.image" alt="" class="size-full object-cover" loading="lazy" />
            <AppIcon v-else name="package" class="size-6 opacity-40" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold break-words text-ink-black">{{ product.name }}</span>
            <span class="mt-0.5 block truncate text-xs text-ink">{{ product.description }}</span>
            <span class="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <span class="font-mono break-all text-ink">{{ product.code }}</span>
              <span v-if="product.variant && product.variant !== '-'" class="rounded-full bg-selected-bg px-2 py-0.5 font-medium text-selected-text">
                {{ product.variant }}
              </span>
            </span>
          </span>
          <span class="flex shrink-0 flex-col items-end gap-1">
            <span class="text-sm font-bold text-ink-black">{{ formatRupiah(product.price) }}</span>
            <AppIcon v-if="!readOnly" name="line-pencil" class="size-4 opacity-60" />
          </span>
        </component>
      </template>
    </CardList>
  </div>
  <section v-else class="overflow-clip rounded-3xl border border-line bg-surface font-inter shadow-[0_2px_4px_rgb(0_0_0/0.02),0_1px_2px_rgb(0_0_0/0.03)]">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-surface-muted px-4 md:px-8 pt-6 pb-6">
      <label class="flex items-center gap-4 text-sm text-ink">
        Show
        <span class="relative">
          <select
            v-model.number="pageSize"
            class="h-[30px] min-w-11 appearance-none rounded-lg border border-control-border bg-surface-muted pr-5 pl-[5px] text-sm text-ink-black"
          >
            <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
          </select>
          <AppIcon name="line-chevron-down" class="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2" />
        </span>
        entries
      </label>

      <label class="relative flex items-center gap-2 text-sm" :class="categoryName ? 'text-ink-black' : 'text-ink'">
        <AppIcon name="line-filter" />
        {{ categoryName ?? 'Filter by Category' }}
        <select v-model="categoryId" class="absolute inset-0 cursor-pointer opacity-0" aria-label="Filter by Category">
          <option :value="null">Semua kategori</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.category }}</option>
        </select>
      </label>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[1100px] table-fixed text-left">
        <colgroup>
          <col v-for="col in columns" :key="col.label" :class="col.width" />
        </colgroup>
        <thead class="bg-surface-muted/50">
          <tr class="border-b border-line">
            <th
              v-for="col in columns"
              :key="col.label"
              scope="col"
              class="px-8 pt-5 pb-5 text-[11px] font-normal tracking-[1.1px] text-ink uppercase"
              :class="col.class"
            >
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody :aria-busy="loading">
          <template v-if="loading">
            <tr v-for="n in 5" :key="n" class="animate-pulse border-t border-line">
              <td v-for="col in columns" :key="col.label" class="px-8 py-5">
                <div class="h-4 w-3/4 rounded bg-surface-muted" />
              </td>
            </tr>
          </template>
          <tr v-else-if="error">
            <td :colspan="columns.length" class="py-16 text-center text-sm text-ink" role="alert">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!products.length">
            <td :colspan="columns.length" class="py-16 text-center text-sm text-ink">
              {{ emptyText }}
            </td>
          </tr>
          <template v-else>
            <ProductTableRow
              v-for="(product, i) in products"
              :key="`${product.code}-${i}`"
              :index="firstIndex + i"
              :product="product"
              @edit="$emit('edit', $event)"
            />
          </template>
        </tbody>
      </table>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-4 bg-surface-muted/20 px-4 md:px-8 py-6">
      <p class="text-xs text-ink">{{ loading || error ? '' : summary }}</p>
      <ProductPagination v-if="!loading && !error && totalPages > 1" v-model:page="page" :total-pages="totalPages" />
    </div>
  </section>
</template>
