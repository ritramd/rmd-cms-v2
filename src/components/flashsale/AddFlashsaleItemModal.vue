<script setup lang="ts">
// Figma: Flashsale Item Modal (1097:37474 / 1097:37897). Step 2 of 2: choose the machine's products that get
// the schedule from step 1 (v1 pages/flashsale/tambah-[machine].vue: product list of GET /products/:vmcode,
// checked rows, then POST /flashsale/:vmcode). The discount is one % for all of them, so no price per row.
import { computed, ref, shallowRef, watch } from 'vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import EntriesPagination from '@/components/ui/EntriesPagination.vue'
import { storageUrl } from '@/config/env'
import { ApiError } from '@/services/api'
import { fetchMachineProducts } from '@/services/flashsale'
import type { FlashsaleSchedule } from '@/types/flashsale'
import type { Pagination, ProductRecord } from '@/types/product'
import { formatRupiah } from '@/utils/format'

const PAGE_SIZE = 10

const props = defineProps<{
  open: boolean
  vmcode: string
  schedule: FlashsaleSchedule | null
  busy?: boolean
  /** Why saving failed. */
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  back: []
  submit: [productIds: number[]]
}>()

const searchQuery = ref('')
const page = ref(1)
const products = shallowRef<ProductRecord[]>([])
const pagination = shallowRef<Pagination>({ page: 1, itemPerPage: PAGE_SIZE, totalItem: 0, totalPage: 1 })
const loading = ref(false)
const loadError = ref<string | null>(null)
const selectedIds = ref<number[]>([])
const warning = ref<string | null>(null)

let requestId = 0
async function loadProducts() {
  const id = ++requestId
  loading.value = true
  loadError.value = null
  try {
    const result = await fetchMachineProducts(props.vmcode, {
      page: page.value,
      itemPerPage: PAGE_SIZE,
      search: searchQuery.value.trim() || undefined,
    })
    if (id !== requestId) return
    products.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    loadError.value = err instanceof ApiError ? err.message : 'Gagal memuat produk mesin ini.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      requestId++
      return
    }
    searchQuery.value = ''
    selectedIds.value = []
    warning.value = null
    if (page.value === 1) void loadProducts()
    else page.value = 1
  },
)

let typingTimer: ReturnType<typeof setTimeout> | undefined
watch(searchQuery, () => {
  if (!props.open) return
  clearTimeout(typingTimer)
  typingTimer = setTimeout(() => {
    if (page.value === 1) void loadProducts()
    else page.value = 1
  }, 300)
})
watch(page, () => {
  if (props.open) void loadProducts()
})

const pageAllSelected = computed(
  () => products.value.length > 0 && products.value.every((p) => selectedIds.value.includes(p.id)),
)
const pageSomeSelected = computed(
  () => !pageAllSelected.value && products.value.some((p) => selectedIds.value.includes(p.id)),
)

function toggleProduct(id: number, checked: boolean) {
  warning.value = null
  selectedIds.value = checked ? [...selectedIds.value, id] : selectedIds.value.filter((x) => x !== id)
}

function togglePage(checked: boolean) {
  warning.value = null
  const pageIds = products.value.map((p) => p.id)
  selectedIds.value = checked
    ? Array.from(new Set([...selectedIds.value, ...pageIds]))
    : selectedIds.value.filter((id) => !pageIds.includes(id))
}

function discounted(price: ProductRecord['price']): string {
  const amount = props.schedule?.amount ?? 0
  return formatRupiah(Math.round((Number(price) || 0) * (1 - amount / 100)))
}

const scheduleSummary = computed(() => {
  const s = props.schedule
  if (!s) return ''
  return `Diskon ${s.amount}% · ${s.start_date} s/d ${s.end_date} · ${s.start_hour}–${s.end_hour} · ${s.days.join(', ')}`
})

function save() {
  if (!selectedIds.value.length) {
    warning.value = 'Silahkan pilih produk yang akan diatur flashsale terlebih dahulu!'
    return
  }
  emit('submit', [...selectedIds.value])
}
</script>

<template>
  <AppModal
    :open="open"
    title="Flashsale Item"
    width="w-full max-w-[1100px]"
    :busy="busy"
    @close="emit('close')"
  >
    <div class="flex flex-col gap-5 font-sans">
      <p v-if="scheduleSummary" class="rounded-lg bg-primary-soft px-4 py-2.5 text-sm text-ink-strong">{{ scheduleSummary }}</p>

      <!-- Search (Figma 1097:37921) -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="relative w-full max-w-[482px]">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari produk apa"
            aria-label="Cari produk mesin"
            class="h-[44px] w-full rounded-lg border border-[#e3e8ee] bg-white pl-10 pr-4 text-sm text-[#1f2937] placeholder:text-[#9ca3af] shadow-xs transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9ca3af]">
            <AppIcon name="search" class="size-4" />
          </span>
        </div>
        <span class="text-sm font-semibold text-primary">{{ selectedIds.length }} produk dipilih</span>
      </div>

      <p v-if="error" class="rounded-lg bg-danger-soft px-4 py-2 text-sm text-danger-strong" role="alert">{{ error }}</p>
      <p v-else-if="warning" class="rounded-lg bg-warning-soft px-4 py-2 text-sm text-warning-strong" role="alert">
        {{ warning }}
      </p>

      <!-- Product list (Figma 1097:37929) -->
      <div class="overflow-x-auto rounded-xl border border-line-soft bg-white">
        <table class="w-full min-w-[760px] text-left">
          <thead class="border-b border-[#f1f5f9] bg-surface-muted/30 text-xs font-semibold uppercase tracking-[0.6px] text-[#94a3b8]">
            <tr>
              <th scope="col" class="w-14 py-3.5 pl-6">
                <AppCheckbox
                  label="Pilih semua produk di halaman ini"
                  :model-value="pageAllSelected"
                  :indeterminate="pageSomeSelected"
                  :disabled="loading || !!loadError || !products.length"
                  @update:model-value="togglePage"
                />
              </th>
              <th scope="col" class="w-24 px-4 py-3.5">Photo</th>
              <th scope="col" class="px-4 py-3.5">Product Name</th>
              <th scope="col" class="w-40 px-4 py-3.5">Price</th>
              <th scope="col" class="w-44 px-4 py-3.5 pr-6">Harga Flashsale</th>
            </tr>
          </thead>
          <tbody :aria-busy="loading">
            <template v-if="loading">
              <tr v-for="n in 5" :key="n" class="animate-pulse border-b border-[#f1f5f9]">
                <td class="py-3.5 pl-6"><div class="size-4 rounded bg-surface-muted" /></td>
                <td class="px-4 py-3.5"><div class="size-12 rounded-lg bg-surface-muted" /></td>
                <td class="px-4 py-3.5"><div class="h-4 w-56 rounded bg-surface-muted" /></td>
                <td class="px-4 py-3.5"><div class="h-4 w-24 rounded bg-surface-muted" /></td>
                <td class="px-4 py-3.5 pr-6"><div class="h-4 w-24 rounded bg-surface-muted" /></td>
              </tr>
            </template>
            <tr v-else-if="loadError">
              <td colspan="5" class="py-12 text-center text-sm text-danger-strong" role="alert">
                {{ loadError }}
                <button type="button" class="ml-2 font-medium text-link hover:underline" @click="loadProducts">Coba lagi</button>
              </td>
            </tr>
            <tr v-else-if="!products.length">
              <td colspan="5" class="py-12 text-center text-sm text-ink-soft">
                {{ searchQuery.trim() ? `Tidak ada produk yang cocok dengan "${searchQuery.trim()}".` : 'Mesin ini belum punya produk.' }}
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="product in products"
                :key="product.id"
                class="border-b border-[#f1f5f9] transition-colors hover:bg-slate-50/50"
                :class="selectedIds.includes(product.id) ? 'bg-primary-soft/40' : ''"
              >
                <td class="py-3.5 pl-6">
                  <AppCheckbox
                    :label="`Pilih ${product.name ?? 'produk'}`"
                    :model-value="selectedIds.includes(product.id)"
                    @update:model-value="toggleProduct(product.id, $event)"
                  />
                </td>
                <td class="px-4 py-3.5">
                  <div class="flex size-12 items-center justify-center overflow-hidden rounded-lg border border-line-soft bg-surface-muted p-1">
                    <img
                      v-if="product.photo"
                      :src="storageUrl(product.photo) ?? undefined"
                      :alt="product.name ?? ''"
                      class="size-full object-contain"
                      loading="lazy"
                    />
                    <AppIcon v-else name="package" class="size-5 text-ink-placeholder" />
                  </div>
                </td>
                <td class="min-w-0 px-4 py-3.5">
                  <p class="truncate text-sm text-[#1a1f36]">{{ product.name ?? '-' }}</p>
                  <p v-if="product.display_name || product.sku" class="truncate text-xs text-[#9ca3af]">
                    {{ product.display_name || product.sku }}
                  </p>
                </td>
                <td class="px-4 py-3.5 text-sm text-[#475569]">{{ formatRupiah(Number(product.price) || 0) }}</td>
                <td class="px-4 py-3.5 pr-6 text-sm font-semibold text-ink-heading">{{ discounted(product.price) }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <EntriesPagination
        v-if="!loading && !loadError && pagination.totalPage > 1"
        v-model:page="page"
        :total-pages="pagination.totalPage"
        class="self-end"
      />

      <!-- Footer (Figma 1097:38326) -->
      <div class="sticky -bottom-5 -mx-6 -mb-5 z-10 flex items-center justify-end gap-3 border-t border-line/40 bg-surface px-6 py-4">
        <button
          type="button"
          class="rounded-[12px] border border-[#e2e8f0] bg-white px-4 py-2.5 text-sm font-medium text-[#475569] transition-colors hover:bg-surface-muted cursor-pointer disabled:opacity-50"
          :disabled="busy"
          @click="emit('back')"
        >
          Kembali
        </button>
        <button
          type="button"
          class="rounded-[12px] bg-[#6495ed] px-5 py-2.5 text-sm font-bold text-white shadow-primary transition-all hover:bg-blue-600 active:scale-95 cursor-pointer disabled:opacity-50"
          :disabled="busy"
          @click="save"
        >
          {{ busy ? 'Menyimpan…' : `Simpan Flashsale${selectedIds.length ? ` (${selectedIds.length})` : ''}` }}
        </button>
      </div>
    </div>
  </AppModal>
</template>
