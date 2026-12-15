<script setup lang="ts">
// Figma: Flashsale Item (1097:36852 list, 1097:37474 with new items). A campaign's products: the list with
// delete, and "Tambah Item Lainnya" rows (product + its flashsale price) saved by "Konfirmasi" or "Save".
// The price is read-only: the campaign's discount % applies to every product (that's what machines read).
import { computed, ref, shallowRef, watch } from 'vue'
import trashIcon from '@/assets/icons/line-trash.svg'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import { storageUrl } from '@/config/env'
import { ApiError } from '@/services/api'
import { addCampaignItems, fetchCampaignItems, fetchMachineProducts, removeCampaignItems } from '@/services/flashsale'
import type { FlashsaleCampaign, FlashsaleCampaignItem } from '@/types/flashsale'
import type { ProductRecord } from '@/types/product'
import { formatRupiah } from '@/utils/format'

/** Machines carry a few dozen products; one page covers them. */
const PRODUCT_PAGE = 100

const props = defineProps<{
  open: boolean
  campaign: FlashsaleCampaign | null
}>()

const emit = defineEmits<{
  close: []
  /** Items were added or removed (the list's item count changed). */
  changed: []
}>()

const { isMobile } = useBreakpoint()
/** Read-only accounts come here to see what the flashsale holds. */
const readOnly = useReadOnly()

interface NewItem {
  key: number
  productId: number | null
}

const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

// ── Items of the campaign ──
const items = shallowRef<FlashsaleCampaignItem[]>([])
const itemsLoading = ref(false)
const itemsError = ref<string | null>(null)
const search = ref('')
const emptyText = computed(() =>
  search.value.trim()
    ? `Tidak ada item yang cocok dengan "${search.value.trim()}".`
    : `Belum ada produk di flashsale ini.${readOnly.value ? '' : ' Klik Tambah Item Lainnya untuk menambahkan.'}`,
)
let itemsRequest = 0

async function loadItems() {
  const campaign = props.campaign
  if (!campaign) return
  const id = ++itemsRequest
  itemsLoading.value = true
  itemsError.value = null
  try {
    const list = await fetchCampaignItems(campaign.id, search.value.trim() || undefined)
    if (id === itemsRequest) items.value = list
  } catch (err) {
    if (id === itemsRequest) itemsError.value = errorText(err, 'Gagal memuat item flashsale.')
  } finally {
    if (id === itemsRequest) itemsLoading.value = false
  }
}

let typingTimer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  if (!props.open) return
  clearTimeout(typingTimer)
  typingTimer = setTimeout(loadItems, 300)
})

// ── The machine's products, for the new rows ──
const products = shallowRef<ProductRecord[]>([])
const productsLoading = ref(false)
const productsError = ref<string | null>(null)
let productsRequest = 0

async function loadProducts() {
  const campaign = props.campaign
  if (!campaign) return
  const id = ++productsRequest
  productsLoading.value = true
  productsError.value = null
  try {
    const result = await fetchMachineProducts(campaign.vmcode, { page: 1, itemPerPage: PRODUCT_PAGE })
    if (id === productsRequest) products.value = result.data
  } catch (err) {
    if (id === productsRequest) productsError.value = errorText(err, 'Gagal memuat produk mesin ini.')
  } finally {
    if (id === productsRequest) productsLoading.value = false
  }
}

const productById = computed(() => new Map(products.value.map((p) => [p.id, p])))
/** Products already in the campaign (the search may hide some; the backend skips duplicates anyway). */
const inCampaign = computed(() => new Set(items.value.map((item) => item.product_id)))

// ── New rows ──
const newItems = ref<NewItem[]>([])
let nextKey = 0
const saving = ref(false)
const saveError = ref<string | null>(null)
const notice = ref<string | null>(null)

function addRow() {
  saveError.value = null
  notice.value = null
  newItems.value = [...newItems.value, { key: ++nextKey, productId: null }]
}

function removeRow(key: number) {
  newItems.value = newItems.value.filter((row) => row.key !== key)
}

function setProduct(key: number, productId: number | null) {
  saveError.value = null
  newItems.value = newItems.value.map((row) => (row.key === key ? { ...row, productId } : row))
}

/** Chosen in another new row or already in the campaign. */
function isTaken(productId: number, key: number): boolean {
  return inCampaign.value.has(productId) || newItems.value.some((row) => row.key !== key && row.productId === productId)
}

function flashsalePrice(product: ProductRecord | undefined): number {
  const price = Number(product?.price) || 0
  return Math.round((price * (100 - (props.campaign?.amount ?? 0))) / 100)
}

/** Saves the new rows. Returns false when nothing could be saved (the error is shown). */
async function confirmNewItems(): Promise<boolean> {
  const campaign = props.campaign
  if (!campaign || !newItems.value.length) return true
  if (newItems.value.some((row) => row.productId === null)) {
    saveError.value = 'Pilih produk untuk setiap item baru, atau hapus barisnya.'
    return false
  }
  saving.value = true
  saveError.value = null
  notice.value = null
  try {
    const productIds = Array.from(new Set(newItems.value.map((row) => row.productId as number)))
    const result = await addCampaignItems(campaign.id, productIds)
    newItems.value = []
    notice.value = result.skipped
      ? `${result.added} item ditambahkan, ${result.skipped} sudah ada di flashsale ini.`
      : `${result.added} item ditambahkan.`
    emit('changed')
    void loadItems()
    return true
  } catch (err) {
    saveError.value = errorText(err, 'Gagal menambahkan item flashsale.')
    return false
  } finally {
    saving.value = false
  }
}

async function save() {
  if (await confirmNewItems()) emit('close')
}

// ── Remove an item ──
const removingIds = ref<number[]>([])

async function removeItem(item: FlashsaleCampaignItem) {
  const campaign = props.campaign
  if (!campaign) return
  removingIds.value = [...removingIds.value, item.flashsale_id]
  saveError.value = null
  notice.value = null
  try {
    await removeCampaignItems(campaign.id, [item.flashsale_id])
    items.value = items.value.filter((row) => row.flashsale_id !== item.flashsale_id)
    emit('changed')
  } catch (err) {
    saveError.value = errorText(err, 'Gagal menghapus item flashsale.')
  } finally {
    removingIds.value = removingIds.value.filter((id) => id !== item.flashsale_id)
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      itemsRequest++
      productsRequest++
      clearTimeout(typingTimer)
      return
    }
    items.value = []
    newItems.value = []
    search.value = ''
    saveError.value = null
    notice.value = null
    void loadItems()
    // Only used to fill the new rows.
    if (!readOnly.value) void loadProducts()
  },
)

const title = computed(() => (props.campaign ? `Flashsale Item · ${props.campaign.name}` : 'Flashsale Item'))
const canAddRow = computed(() => !productsLoading.value && !productsError.value && products.value.length > 0)
</script>

<template>
  <AppModal :open="open" :title="title" width="w-[1100px]" tall :busy="saving" @close="emit('close')">
    <div class="flex flex-col gap-5 font-inter max-md:min-h-full">
      <p v-if="campaign" class="text-sm text-ink-soft">
        Diskon {{ campaign.amount }}% untuk semua item · harga flashsale dihitung otomatis.
      </p>

      <!-- Search + Tambah Item Lainnya (1097:36870) -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="relative w-full max-w-[400px]">
          <input
            v-model="search"
            type="search"
            placeholder="Cari produk apa"
            aria-label="Cari produk di flashsale ini"
            class="h-11 w-full rounded-lg border border-line bg-surface pr-4 pl-10 text-sm text-ink-heading shadow-xs placeholder:text-ink-placeholder focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
          <AppIcon name="search" class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-placeholder" />
        </div>
        <button
          v-if="!readOnly"
          type="button"
          class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6495ed] px-4 py-2.5 text-sm font-bold max-md:min-h-11 max-md:w-full max-md:justify-center text-white shadow-primary transition-all hover:bg-primary-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!canAddRow || saving"
          @click="addRow"
        >
          <AppIcon name="line-plus" class="size-4" />
          Tambah Item Lainnya
        </button>
      </div>

      <p v-if="productsError" class="text-sm text-danger-strong" role="alert">
        {{ productsError }}
        <button type="button" class="touch-target ml-2 font-medium text-link hover:underline" @click="loadProducts">Coba lagi</button>
      </p>
      <p v-else-if="!readOnly && !productsLoading && !products.length" class="text-sm text-ink-soft">
        Mesin ini belum punya produk. Tambahkan produk ke mesin lewat Planogram dulu.
      </p>

      <!-- New items (1097:37946) -->
      <div v-if="newItems.length" class="flex flex-col gap-3 border-b border-line pb-5">
        <div v-for="(row, idx) in newItems" :key="row.key" class="grid grid-cols-[1fr_1fr_auto] items-end gap-4 max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-3">
          <label class="flex flex-col gap-1.5 max-md:col-span-2">
            <span class="text-[11px] font-semibold tracking-[0.6px] text-ink-subtle uppercase">New Item #{{ idx + 1 }}</span>
            <span class="relative flex items-center">
              <span class="pointer-events-none absolute left-2 z-10 flex size-8 items-center justify-center overflow-hidden rounded-md bg-surface-muted">
                <img
                  v-if="row.productId && productById.get(row.productId)?.photo"
                  :src="storageUrl(productById.get(row.productId)?.photo ?? null) ?? undefined"
                  alt=""
                  class="size-full object-contain"
                />
                <AppIcon v-else name="package" class="size-4 text-ink-placeholder" />
              </span>
              <AppSelect
                :model-value="row.productId"
                class="h-12 w-full rounded-lg border border-line bg-surface pl-12 text-sm text-ink-heading focus:border-primary focus:outline-none"
                :aria-label="`Produk item baru ${idx + 1}`"
                @update:model-value="setProduct(row.key, $event === null ? null : Number($event))"
              >
                <option :value="null" disabled>Pilih produk</option>
                <option v-for="product in products" :key="product.id" :value="product.id" :disabled="isTaken(product.id, row.key)">
                  {{ product.name ?? '-' }}{{ product.display_name ? ` · ${product.display_name}` : '' }}{{ inCampaign.has(product.id) ? ' (sudah ada)' : '' }}
                </option>
              </AppSelect>
            </span>
          </label>
          <div class="flex flex-col gap-1.5">
            <span class="text-[11px] font-semibold tracking-[0.6px] text-ink-subtle uppercase">Price</span>
            <span class="flex h-12 items-center overflow-hidden rounded-lg border border-line bg-surface-muted/40 text-sm">
              <span class="flex h-full items-center border-r border-line bg-surface-muted px-3 font-semibold text-ink-muted">Rp</span>
              <span class="px-3 font-semibold text-ink-heading">
                {{ row.productId ? formatRupiah(flashsalePrice(productById.get(row.productId))).replace(/^Rp\s?/, '') : '0' }}
              </span>
              <span v-if="row.productId" class="text-xs text-ink-subtle line-through">
                {{ formatRupiah(Number(productById.get(row.productId)?.price) || 0) }}
              </span>
            </span>
          </div>
          <button
            type="button"
            class="mb-1.5 inline-flex size-9 max-md:mb-0.5 max-md:size-11 cursor-pointer items-center justify-center rounded-lg bg-ink-subtle/70 text-white transition-colors hover:bg-ink-subtle"
            :aria-label="`Hapus item baru ${idx + 1}`"
            @click="removeRow(row.key)"
          >
            <span class="block h-0.5 w-3.5 rounded bg-current" />
          </button>
        </div>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-2 self-end rounded-xl bg-[#22c55e] px-4 py-2.5 text-sm max-md:min-h-11 font-bold text-white shadow-sm transition-colors hover:bg-green-600 disabled:opacity-50"
          :disabled="saving"
          @click="confirmNewItems"
        >
          <AppIcon name="check" class="size-4" />
          {{ saving ? 'Menyimpan…' : 'Konfirmasi' }}
        </button>
      </div>

      <p v-if="saveError" class="max-md:hidden rounded-lg bg-danger-soft px-4 py-2 text-sm text-danger-strong" role="alert">{{ saveError }}</p>
      <p v-else-if="notice" class="rounded-lg bg-success-soft px-4 py-2 text-sm text-success-strong" role="status">{{ notice }}</p>

      <!-- Items of the campaign (1097:36905) -->
      <template v-if="isMobile">
        <p v-if="itemsError" class="py-8 text-center text-sm text-danger-strong" role="alert">
          {{ itemsError }}
          <button type="button" class="min-h-11 px-3 font-bold text-primary-hover hover:underline" @click="loadItems">Coba lagi</button>
        </p>
        <div v-else-if="itemsLoading && !items.length" class="flex flex-col gap-3" aria-busy="true">
          <div v-for="n in 3" :key="n" class="h-14 animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <p v-else-if="!items.length" class="py-8 text-center text-sm text-ink-soft">{{ emptyText }}</p>
        <ul v-else aria-label="Item flashsale" class="divide-y divide-line-soft" :aria-busy="itemsLoading">
          <li v-for="item in items" :key="item.flashsale_id" class="flex items-center gap-3 py-3 first:pt-0">
            <span class="flex size-12 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface-muted p-1">
              <img v-if="item.photo" :src="storageUrl(item.photo) ?? undefined" alt="" class="size-full object-contain" loading="lazy" />
              <AppIcon v-else name="package" class="size-5 text-ink-placeholder" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="line-clamp-2 text-sm font-semibold break-words text-ink-strong">{{ item.name }}</p>
              <p class="mt-0.5 flex flex-wrap gap-x-2 text-sm text-ink-heading">
                <span class="font-semibold">{{ formatRupiah(item.flashsale_price) }}</span>
                <span class="text-xs leading-5 text-ink-subtle line-through">{{ formatRupiah(item.price) }}</span>
              </p>
            </div>
            <button
              v-if="!readOnly"
              type="button"
              class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-danger-soft focus-visible:outline-2 focus-visible:outline-danger disabled:opacity-50"
              :aria-label="`Hapus ${item.name} dari flashsale`"
              :disabled="removingIds.includes(item.flashsale_id)"
              @click="removeItem(item)"
            >
              <TintedIcon :src="trashIcon" color="bg-danger-strong" class="size-[18px]" />
            </button>
          </li>
        </ul>
      </template>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-left">
          <thead>
            <tr class="border-b border-line text-[11px] font-semibold tracking-[0.6px] text-ink-subtle uppercase">
              <th scope="col" class="w-14 px-4 py-3">No</th>
              <th scope="col" class="w-24 px-4 py-3">Photo</th>
              <th scope="col" class="px-4 py-3">Product Name</th>
              <th scope="col" class="w-48 px-4 py-3">Price</th>
              <th v-if="!readOnly" scope="col" class="w-24 px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody :aria-busy="itemsLoading" class="text-sm">
            <template v-if="itemsLoading">
              <tr v-for="n in 3" :key="n" class="animate-pulse" aria-hidden="true">
                <td class="px-4 py-4"><div class="h-4 w-6 rounded bg-surface-muted" /></td>
                <td class="px-4 py-4"><div class="size-10 rounded-lg bg-surface-muted" /></td>
                <td class="px-4 py-4"><div class="h-4 w-56 rounded bg-surface-muted" /></td>
                <td class="px-4 py-4"><div class="h-4 w-24 rounded bg-surface-muted" /></td>
                <td v-if="!readOnly" class="px-4 py-4" />
              </tr>
            </template>
            <tr v-else-if="itemsError">
              <td colspan="5" class="py-10 text-center text-danger-strong" role="alert">
                {{ itemsError }}
                <button type="button" class="ml-2 font-medium text-link hover:underline" @click="loadItems">Coba lagi</button>
              </td>
            </tr>
            <tr v-else-if="!items.length">
              <td colspan="5" class="py-10 text-center text-ink-soft">
                {{ emptyText }}
              </td>
            </tr>
            <template v-else>
              <tr v-for="(item, i) in items" :key="item.flashsale_id" class="border-b border-surface-muted last:border-b-0">
                <td class="px-4 py-4 text-ink-subtle">{{ i + 1 }}</td>
                <td class="px-4 py-4">
                  <div class="flex size-10 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-muted p-0.5">
                    <img v-if="item.photo" :src="storageUrl(item.photo) ?? undefined" :alt="item.name" class="size-full object-contain" loading="lazy" />
                    <AppIcon v-else name="package" class="size-4 text-ink-placeholder" />
                  </div>
                </td>
                <td class="px-4 py-4 text-ink-navy">{{ item.name }}</td>
                <td class="px-4 py-4">
                  <p class="font-semibold text-ink-heading">{{ formatRupiah(item.flashsale_price) }}</p>
                  <p class="text-xs text-ink-subtle line-through">{{ formatRupiah(item.price) }}</p>
                </td>
                <td v-if="!readOnly" class="px-4 py-4 text-right">
                  <button
                    type="button"
                    class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg bg-[#ef4444] text-white transition-colors hover:bg-red-600 disabled:opacity-50"
                    :aria-label="`Hapus ${item.name} dari flashsale`"
                    :disabled="removingIds.includes(item.flashsale_id)"
                    @click="removeItem(item)"
                  >
                    <svg class="size-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                      <path d="M3.5 3.5l7 7m0-7l-7 7" />
                    </svg>
                  </button>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Footer (1097:37092) -->
      <div class="sheet-footer sticky -bottom-(--modal-pb) z-10 -mx-4 md:-mx-6 -mb-(--modal-pb) flex items-center justify-end gap-3 border-t border-line/40 bg-surface px-4 md:px-6 py-4 max-md:mt-auto">
        <SheetError :message="saveError" />
        <button
          type="button"
          class="cursor-pointer rounded-[12px] border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted disabled:opacity-50"
          :disabled="saving"
          @click="emit('close')"
        >
          {{ readOnly ? 'Tutup' : isMobile ? 'Batal' : 'Cancel' }}
        </button>
        <button
          v-if="!readOnly"
          type="button"
          class="cursor-pointer rounded-[12px] bg-[#6495ed] px-5 py-2.5 text-sm font-bold text-white shadow-primary transition-all hover:bg-primary-hover active:scale-95 disabled:opacity-50"
          :disabled="saving"
          @click="save"
        >
          {{ saving ? 'Menyimpan…' : isMobile ? 'Simpan' : 'Save' }}
        </button>
      </div>
    </div>
  </AppModal>
</template>
