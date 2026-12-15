<script setup lang="ts">
// Editor of one planogram template, also for a new one at /baru
// (v1 pages/kelola-vending/draft-planogram/[id].vue, same paths). Not in Figma.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import {
  onBeforeRouteLeave,
  onBeforeRouteUpdate,
  RouterLink,
  useRoute,
  useRouter,
  type RouteLocationNormalized,
} from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import ProductPickerModal from '@/components/planogram-template/ProductPickerModal.vue'
import TemplateExcelUpload from '@/components/planogram-template/TemplateExcelUpload.vue'
import TemplateSlotList from '@/components/planogram-template/TemplateSlotList.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useTemplateUpload } from '@/composables/useTemplateUpload'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchPlanogramProducts } from '@/services/planogram'
import { createTemplate, fetchTemplate, updateTemplate } from '@/services/planogramTemplate'
import type {
  PlanogramTemplate,
  TemplateProduct,
  TemplateSlot,
  TemplateSlotRow,
  TemplateUpload,
} from '@/types/planogramTemplate'
import { downloadPlanogramXlsx } from '@/utils/planogramExcel'
import { slotErrors, toTemplateProduct } from '@/utils/planogramTemplate'

const props = defineProps<{
  /** Template id, or "baru". */
  id: string
}>()

const NAME_MAX = 100

const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()
const uploads = useTemplateUpload()

/** Set when staff edit a template of another client (see DraftPlanogramPage). */
const clientId = computed(() => Number(route.query.clientId) || null)
const clientQuery = computed(() => (clientId.value ? { clientId: clientId.value } : {}))
const listLink = computed(() => ({ name: 'draft-planogram', query: clientQuery.value }))

const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')
function notify(message: string, variant: 'success' | 'error' = 'success') {
  toastVariant.value = variant
  toast.value = message
}

// ── Products: the client's catalogue plus what the template already holds ──
const catalogue = shallowRef<TemplateProduct[]>([])
const held = shallowRef<TemplateProduct[]>([])
const catalogueState = ref<'loading' | 'ready' | 'failed'>('loading')
const catalogueError = ref<string | null>(null)

async function loadCatalogue() {
  catalogueState.value = 'loading'
  catalogueError.value = null
  try {
    catalogue.value = (await fetchPlanogramProducts(clientId.value)).map(toTemplateProduct)
    catalogueState.value = 'ready'
  } catch (err) {
    catalogueState.value = 'failed'
    catalogueError.value = err instanceof ApiError ? err.message : 'Gagal memuat daftar produk.'
  }
}
let catalogueRequest = loadCatalogue()

function retryCatalogue() {
  catalogueRequest = loadCatalogue()
}

const products = computed(() => {
  const map = new Map(catalogue.value.map((product) => [product.id, product]))
  const outsideCatalogue = catalogueState.value === 'ready'
  for (const product of held.value) {
    if (!map.has(product.id)) map.set(product.id, { ...product, outsideCatalogue })
  }
  return map
})
const availableProducts = computed(() => [...products.value.values()].filter((product) => !product.deleted))

/** For reading an Excel file: waits for the catalogue, and tries again when it failed before. */
async function productsForUpload() {
  if (catalogueState.value === 'failed') retryCatalogue()
  await catalogueRequest
  if (catalogueError.value) throw new ApiError(0, catalogueError.value)
  return availableProducts.value
}

// ── The template on screen ──
const templateId = ref<number | null>(null)
const name = ref('')
const rows = ref<TemplateSlotRow[]>([])
const loading = ref(true)
const loadError = ref<string | null>(null)
/** Empty fields of a new template are only pointed out once the user tries to save. */
const showErrors = ref(false)

let nextKey = 1
const toRow = (slot: Partial<TemplateSlot>): TemplateSlotRow => ({
  key: nextKey++,
  slot: slot.slot ?? null,
  product_id: slot.product_id ?? null,
  capacity: slot.capacity ?? null,
  promo_price: slot.promo_price ?? 0,
})

const content = computed(() =>
  JSON.stringify([name.value.trim(), rows.value.map((r) => [r.slot, r.product_id, r.capacity, r.promo_price ?? 0])]),
)
const savedContent = ref('')
const dirty = computed(() => !loading.value && !loadError.value && content.value !== savedContent.value)

function show(template: PlanogramTemplate) {
  templateId.value = template.id
  name.value = template.name
  held.value = template.products
  rows.value = template.slots.map(toRow)
  savedContent.value = content.value
  showErrors.value = true
}

function startNew() {
  const upload = uploads.take()
  templateId.value = null
  held.value = []
  name.value = upload?.name.slice(0, NAME_MAX) ?? ''
  rows.value = upload ? upload.slots.map(toRow) : [toRow({ slot: 1 })]
  savedContent.value = upload ? '' : content.value // an uploaded file isn't saved yet
  showErrors.value = upload !== null
}

let requestId = 0
async function load() {
  const request = ++requestId
  loadError.value = null
  if (props.id === 'baru') {
    startNew()
    loading.value = false
    return
  }
  loading.value = true
  try {
    const template = await fetchTemplate(Number(props.id), clientId.value)
    if (request === requestId) show(template)
  } catch (err) {
    if (request !== requestId) return
    if (err instanceof ApiError && err.status === 404) {
      loadError.value = 'Template ini tidak ditemukan. Mungkin sudah dihapus.'
    } else {
      loadError.value = err instanceof ApiError ? err.message : 'Gagal memuat template.'
    }
  } finally {
    if (request === requestId) loading.value = false
  }
}
// After the first save the address changes from /baru to the new id; that template is already on screen.
watch(
  () => props.id,
  (id) => {
    if (id !== String(templateId.value)) void load()
  },
  { immediate: true },
)

// ── Editing ──
const indexOf = (key: number) => rows.value.findIndex((row) => row.key === key)
const nextSlot = () => Math.max(0, ...rows.value.map((row) => row.slot ?? 0)) + 1

function updateRow(key: number, change: Partial<TemplateSlotRow>) {
  const row = rows.value[indexOf(key)]
  if (row) Object.assign(row, change)
}
function addRow() {
  rows.value.push(toRow({ slot: nextSlot(), capacity: rows.value.at(-1)?.capacity ?? undefined }))
}
function duplicateRow(key: number) {
  const i = indexOf(key)
  if (i >= 0) rows.value.splice(i + 1, 0, { ...rows.value[i], key: nextKey++, slot: nextSlot() })
}
function removeRow(key: number) {
  rows.value = rows.value.filter((row) => row.key !== key)
}
function sortRows() {
  rows.value = [...rows.value].sort((a, b) => (a.slot ?? Infinity) - (b.slot ?? Infinity))
}
function replaceRows(upload: TemplateUpload) {
  rows.value = upload.slots.map(toRow)
  showErrors.value = true
}

const pickingKey = ref<number | null>(null)
const pickingProductId = computed(() => rows.value.find((row) => row.key === pickingKey.value)?.product_id ?? null)
function pickProduct(productId: number) {
  if (pickingKey.value !== null) updateRow(pickingKey.value, { product_id: productId })
  pickingKey.value = null
}

const errors = computed(() => slotErrors(rows.value, products.value))
const shownErrors = computed(() => (showErrors.value ? errors.value : new Map<number, string>()))

// ── Save and download ──
const saving = ref(false)
const nameInput = ref<HTMLInputElement | null>(null)

/** Says what is missing and returns false when the template can't be saved yet. */
function checkInput(): boolean {
  if (!name.value.trim()) {
    notify('Nama template wajib diisi.', 'error')
    nameInput.value?.focus()
    return false
  }
  if (!rows.value.length) {
    notify('Tambahkan minimal 1 slot.', 'error')
    return false
  }
  if (errors.value.size) {
    showErrors.value = true
    notify(`Perbaiki ${errors.value.size} slot yang ditandai.`, 'error')
    void nextTick(() => document.querySelector('[data-invalid-slot]')?.scrollIntoView({ block: 'center' }))
    return false
  }
  return true
}

async function save() {
  if (saving.value || !checkInput()) return
  const id = templateId.value
  const request = requestId
  const input = {
    name: name.value.trim(),
    // checkInput made sure nothing is empty.
    slots: rows.value
      .map((row) => ({
        slot: Number(row.slot),
        product_id: Number(row.product_id),
        capacity: Number(row.capacity),
        promo_price: row.promo_price ?? 0,
      }))
      .sort((a, b) => a.slot - b.slot),
  }
  saving.value = true
  try {
    const saved = await (id === null
      ? createTemplate(input, clientId.value)
      : updateTemplate(id, input, clientId.value))
    if (request !== requestId) return // the user left, or opened another template
    show(saved)
    notify('Template tersimpan.')
    if (id === null) {
      const params = { id: String(templateId.value) }
      await router.replace({ name: 'draft-planogram-editor', params, query: clientQuery.value })
    }
  } catch (err) {
    notify(err instanceof ApiError ? err.message : 'Gagal menyimpan template.', 'error')
  } finally {
    saving.value = false
  }
}

const downloading = ref(false)
async function download() {
  downloading.value = true
  try {
    await downloadPlanogramXlsx(rows.value, products.value, name.value)
  } catch {
    notify('Gagal membuat file Excel.', 'error')
  } finally {
    downloading.value = false
  }
}

// ── Unsaved changes ──
const leavingTo = shallowRef<RouteLocationNormalized | null>(null)
let leaveConfirmed = false

function guard(to: RouteLocationNormalized) {
  if (!dirty.value || leaveConfirmed || to.name === 'login') return true
  leavingTo.value = to
  return false
}
onBeforeRouteLeave(guard)
onBeforeRouteUpdate(guard)

function leave() {
  const target = leavingTo.value
  if (!target) return
  leavingTo.value = null
  leaveConfirmed = true
  void router.push(target.fullPath).finally(() => (leaveConfirmed = false))
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warnBeforeUnload))
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warnBeforeUnload)
  requestId++ // a response arriving after the page closed is ignored
})

const title = computed(() => (props.id === 'baru' ? 'Template Baru' : 'Ubah Template'))
const breadcrumb = computed(() => [
  { label: 'Draft Planogram', to: router.resolve(listLink.value).fullPath },
  { label: title.value },
])
const saveState = computed(() => {
  if (dirty.value) return 'Perubahan belum disimpan'
  return templateId.value === null ? 'Belum disimpan' : 'Semua perubahan tersimpan'
})
</script>

<template>
  <DashboardLayout :title="title">
    <template #header><PageHeader :title="title" /></template>

    <AppBreadcrumb v-if="!isMobile" :items="breadcrumb" />

    <div
      v-if="loading"
      class="h-96 animate-pulse rounded-2xl bg-surface shadow-card"
      role="status"
      aria-label="Memuat template"
    />
    <StatePanel
      v-else-if="loadError"
      variant="error"
      title="Template tidak bisa dibuka"
      :description="loadError"
      @retry="load"
    >
      <RouterLink :to="listLink" class="mt-3 text-sm font-semibold text-action-hover hover:underline">
        Kembali ke daftar template
      </RouterLink>
    </StatePanel>

    <template v-else>
      <!-- Closed while saving: the answer replaces what is on screen. -->
      <fieldset
        :disabled="saving"
        class="min-w-0 rounded-2xl border border-line bg-surface p-4 font-inter shadow-card md:p-6"
      >
        <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <label class="flex w-full flex-col gap-1.5 md:max-w-md" data-tour="template-name">
            <span class="text-sm font-medium text-ink">Nama Template</span>
            <input
              ref="nameInput"
              v-model="name"
              type="text"
              :maxlength="NAME_MAX"
              placeholder="mis. Planogram A"
              class="h-11 w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
            />
          </label>
          <div class="flex gap-3 max-md:*:flex-1" data-tour="template-excel">
            <TemplateExcelUpload
              replaces
              :load-products="productsForUpload"
              @upload="replaceRows"
              @error="notify($event, 'error')"
            />
            <AppButton class="justify-center max-lg:min-h-11" :disabled="!rows.length || downloading" @click="download">
              Download
            </AppButton>
          </div>
        </div>

        <div class="mt-6 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-sm">
          <p class="text-ink">
            <strong class="font-semibold text-ink-black">{{ rows.length }} slot</strong>
            <span v-if="shownErrors.size" class="ml-3 font-semibold text-critical-text">
              {{ shownErrors.size }} perlu diperbaiki
            </span>
          </p>
          <button
            type="button"
            class="min-h-11 rounded-lg px-2 font-semibold text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="sortRows"
          >
            Urutkan slot
          </button>
        </div>

        <TemplateSlotList
          data-tour="page-content"
          :rows="rows"
          :products="products"
          :errors="shownErrors"
          @update="updateRow"
          @pick="pickingKey = $event"
          @duplicate="duplicateRow"
          @remove="removeRow"
        />
        <button
          type="button"
          class="mt-4 min-h-11 w-full rounded-xl border border-dashed border-control-border text-sm font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover"
          @click="addRow"
        >
          Tambah Slot
        </button>
      </fieldset>

      <!-- Stays in reach below a long list; on wide screens clear of the help button. -->
      <div
        class="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] font-inter max-md:-mx-4 max-md:border-t md:bottom-4 md:mr-14 md:rounded-2xl md:border md:pb-3 md:shadow-card"
        data-tour="page-action"
      >
        <p class="mr-auto text-sm text-ink max-sm:hidden">{{ saveState }}</p>
        <AppButton class="justify-center max-lg:min-h-11 max-sm:flex-1" @click="router.push(listLink)">
          {{ dirty ? 'Batal' : 'Kembali' }}
        </AppButton>
        <AppButton
          variant="primary"
          class="justify-center max-lg:min-h-11 max-sm:flex-1"
          :disabled="!dirty || saving"
          @click="save"
        >
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </template>

    <ProductPickerModal
      :open="pickingKey !== null"
      :products="availableProducts"
      :selected-id="pickingProductId"
      :loading="catalogueState === 'loading'"
      :error="catalogueError"
      @select="pickProduct"
      @retry="retryCatalogue"
      @close="pickingKey = null"
    />
    <ConfirmDialog
      :open="leavingTo !== null"
      title="Perubahan belum disimpan"
      message="Perubahan di template ini hilang kalau Anda meninggalkan halaman."
      confirm-label="Tinggalkan"
      cancel-label="Tetap di sini"
      @confirm="leave"
      @close="leavingTo = null"
    />
    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
