<script setup lang="ts">
// Editor of one planogram template, also for a new one at /baru?type=<machine type>: products are dragged onto a
// digital rack (v1 pages/kelola-vending/draft-planogram/[id].vue, same paths). Not in Figma.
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
import ProductPalette from '@/components/planogram-template/ProductPalette.vue'
import SlotEditor from '@/components/planogram-template/SlotEditor.vue'
import SlotRack from '@/components/planogram-template/SlotRack.vue'
import TemplateExcelUpload from '@/components/planogram-template/TemplateExcelUpload.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useRackEditor } from '@/composables/useRackEditor'
import { useTemplateUpload } from '@/composables/useTemplateUpload'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchKelolaVendingMachines } from '@/services/kelolaVending'
import { fetchPlanogram, fetchPlanogramProducts } from '@/services/planogram'
import { createTemplate, fetchTemplate, updateTemplate } from '@/services/planogramTemplate'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import type { PlanogramItem } from '@/types/planogram'
import type {
  PlanogramTemplate,
  RackTile,
  TemplateProduct,
  TemplateSlot,
  TemplateSlotRow,
  TemplateUpload,
} from '@/types/planogramTemplate'
import { formatRupiah } from '@/utils/format'
import { downloadPlanogramXlsx } from '@/utils/planogramExcel'
import {
  machinesFor,
  emptyRack,
  machineTypeLabel,
  missingSlots,
  nextShelf,
  nextSlot,
  NO_MACHINE_TYPE,
  slotErrors,
  toTemplateProduct,
  type RackDrag,
} from '@/utils/planogramTemplate'

const props = defineProps<{
  /** Template id, or "baru". */
  id: string
}>()

const NAME_MAX = 100

const route = useRoute()
const router = useRouter()
const { isMobile, isDesktop, isWide } = useBreakpoint()
const uploads = useTemplateUpload()

/** Set when staff edit a template of another client (see DraftPlanogramPage). */
const clientId = computed(() => Number(route.query.clientId) || null)
const clientQuery = computed(() => (clientId.value ? { clientId: clientId.value } : {}))
const listLink = computed(() => ({
  name: 'draft-planogram',
  query: { ...clientQuery.value, type: machineType.value ?? NO_MACHINE_TYPE },
}))

const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')
function notify(message: string, variant: 'success' | 'error' = 'success') {
  toastVariant.value = variant
  toast.value = message
}

// ── Products: the client's catalogue plus what the template already holds and the reference machine has ──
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
  for (const item of referenceSlots.value) {
    if (map.has(item.product_id)) continue
    map.set(item.product_id, {
      id: item.product_id,
      name: item.product,
      sku: item.sku === '-' ? '' : item.sku,
      price: item.price,
      photo: item.photo ?? null,
      unavailable: outsideCatalogue,
    })
  }
  return map
})
const availableProducts = computed(() =>
  [...products.value.values()].filter((product) => !product.deleted && !product.unavailable),
)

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
const machineType = ref<string | null>(null)
const version = ref(0)
/** Frozen by CS or dev: the rack is only shown. */
const frozen = ref(false)
const loading = ref(true)
const loadError = ref<string | null>(null)

/** A slot without a capacity gets the reference machine's, or else that of the nearest filled slot. */
function defaultCapacity(row: TemplateSlotRow): number | null {
  const there = referenceBySlot.value.get(row.slot ?? 0)
  if (there) return there.capacity
  const distance = (other: TemplateSlotRow) => Math.abs((other.slot ?? 0) - (row.slot ?? 0))
  const filled = rack.rows.value.filter((other) => other.product_id && other.capacity !== null)
  return filled.sort((a, b) => distance(a) - distance(b))[0]?.capacity ?? null
}
const rack = useRackEditor(defaultCapacity, (slot) => nextSlot(machineType.value, slot))
const { rows, selected, selectedKey, pending, canUndo, canRestore } = rack

/** What gets saved: empty slots are only there to drop something on. */
const filledRows = computed(() =>
  rows.value.filter((row) => row.product_id !== null).sort((a, b) => (a.slot ?? Infinity) - (b.slot ?? Infinity)),
)
const layout = computed(() =>
  JSON.stringify(filledRows.value.map((r) => [r.slot, r.product_id, r.capacity, r.promo_price ?? 0])),
)
const saved = ref({ name: '', layout: '', reference: null as string | null })
const dirty = computed(
  () =>
    !loading.value &&
    !loadError.value &&
    (name.value.trim() !== saved.value.name ||
      layout.value !== saved.value.layout ||
      referenceCode.value !== saved.value.reference),
)

/** The template as the API has it; the slots on screen are the same ones. */
function markSaved(template: PlanogramTemplate) {
  templateId.value = template.id
  name.value = template.name
  version.value = template.version
  frozen.value = template.locked
  held.value = template.products
  rack.markStart()
  saved.value = { name: template.name, layout: layout.value, reference: referenceCode.value }
}

function show(template: PlanogramTemplate) {
  machineType.value = template.machineType
  rack.reset(template.slots)
  void loadReference(template.referenceMachine)
  markSaved(template)
}

function startNew() {
  const upload = uploads.take()
  const type = route.query.type
  templateId.value = null
  frozen.value = false
  machineType.value = typeof type === 'string' && type !== NO_MACHINE_TYPE ? type : null
  held.value = []
  name.value = upload?.name.slice(0, NAME_MAX) ?? ''
  void loadReference(null)
  rack.reset(upload?.slots ?? emptyRack(machineType.value).map((slot) => ({ slot })))
  // An uploaded file isn't saved yet, so leaving warns about it.
  saved.value = { name: '', layout: upload ? '' : layout.value, reference: null }
  void useOnlyMachine()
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

// ── Reference machine: where a new rack starts from, and what the template is compared with ──
const machines = shallowRef<KelolaVendingMachine[]>([])
const machinesFailed = ref(false)
async function loadMachines() {
  machinesFailed.value = false
  try {
    machines.value = await fetchKelolaVendingMachines()
  } catch {
    machinesFailed.value = true
  }
}
const machineRequest = loadMachines()

const referenceCode = ref<string | null>(null)
const referenceSlots = shallowRef<PlanogramItem[]>([])
const referenceState = ref<'idle' | 'loading' | 'failed'>('idle')
const referenceBySlot = computed(() => new Map(referenceSlots.value.map((item) => [item.slot, item])))

const machineOptions = computed(() => {
  const options = machinesFor(machines.value, clientId.value, machineType.value).map(({ code, name }) => ({
    code,
    label: name && name !== code ? `${name} (${code})` : code,
  }))
  const current = referenceCode.value
  // The machine may have been moved to another client since.
  if (current && !options.some((option) => option.code === current)) options.push({ code: current, label: current })
  return options
})

/** The layout last copied from a machine: while it's unchanged, another machine may replace it. */
let copiedLayout = ''
const toSlot = (item: PlanogramItem): TemplateSlot => ({
  slot: item.slot,
  product_id: item.product_id,
  capacity: item.capacity,
  promo_price: item.promo_price,
})

let referenceRequest = 0
async function loadReference(code: string | null) {
  const request = ++referenceRequest
  referenceCode.value = code
  referenceSlots.value = []
  referenceState.value = code ? 'loading' : 'idle'
  if (!code) return
  try {
    const items = await fetchPlanogram(code)
    if (request !== referenceRequest) return
    // Older machines can have more than one row for a slot; the first is used.
    referenceSlots.value = items.filter((item, i) => items.findIndex((other) => other.slot === item.slot) === i)
    referenceState.value = 'idle'
  } catch {
    if (request === referenceRequest) referenceState.value = 'failed'
    return
  }
  if (!referenceSlots.value.length) return
  if (templateId.value === null && (!filledRows.value.length || layout.value === copiedLayout)) {
    copyReference()
  } else {
    const isOnMachine = (row: TemplateSlotRow) => referenceBySlot.value.has(row.slot ?? 0)
    rows.value = rows.value.filter((row) => row.product_id !== null || isOnMachine(row))
    addReferenceSlots()
  }
}

/** Places for the machine's slots the template leaves empty. */
function addReferenceSlots() {
  rack.addEmpty(referenceSlots.value.map((item) => item.slot))
}

/** Puts the machine's layout on the rack. */
function copyReference() {
  const slots = referenceSlots.value.map(toSlot)
  if (templateId.value !== null || canUndo.value) {
    rack.replace(slots)
  } else {
    // Nothing was arranged by hand yet, so there's nothing to lose either.
    rack.reset(slots)
    saved.value = { ...saved.value, layout: layout.value, reference: referenceCode.value }
  }
  copiedLayout = layout.value
}

/** A type with a single machine doesn't need a choice. */
async function useOnlyMachine() {
  const request = requestId
  await machineRequest
  if (request !== requestId || templateId.value !== null || referenceCode.value || !machineType.value) return
  const [only, ...others] = machinesFor(machines.value, clientId.value, machineType.value)
  if (!only || others.length) return
  if (saved.value.reference === null) saved.value = { ...saved.value, reference: only.code }
  void loadReference(only.code)
}

// After the first save the address changes from /baru to the new id; that template is already on screen.
watch(
  () => (props.id === 'baru' ? `baru ${String(route.query.type ?? '')}` : props.id),
  (id) => {
    if (id !== String(templateId.value)) void load()
  },
  { immediate: true },
)

// ── Rack ──
const errors = computed(() => slotErrors(rows.value, products.value))

function differs(row: TemplateSlotRow): boolean {
  if (!referenceSlots.value.length || !row.slot) return false
  const there = referenceBySlot.value.get(row.slot)
  if (!there || !row.product_id) return Boolean(there) || row.product_id !== null
  return (
    there.product_id !== row.product_id ||
    there.capacity !== row.capacity ||
    there.promo_price !== (row.promo_price ?? 0)
  )
}

const tiles = computed<RackTile[]>(() =>
  rows.value.map((row) => {
    const product = row.product_id ? products.value.get(row.product_id) : undefined
    return {
      key: row.key,
      slot: row.slot,
      name: row.product_id ? (product?.name ?? `Produk #${row.product_id}`) : undefined,
      photo: product?.photo,
      capacity: row.capacity,
      changed: differs(row),
      error: errors.value.get(row.key),
    }
  }),
)
const changedCount = computed(() => tiles.value.filter((tile) => tile.changed).length)

function drop(key: number, dragged: RackDrag) {
  rack.put(key, dragged)
  if (isWide.value) selectedKey.value = key // below that the details would cover the rack
}

function pickSlot(key: number) {
  if (pending.value) {
    drop(key, pending.value)
    return
  }
  const row = rows.value.find((r) => r.key === key)
  // Without the details beside the rack, an empty slot only needs a product.
  if (!isWide.value && !row?.product_id && !errors.value.has(key)) pickingKey.value = key
  else selectedKey.value = key
}

function pickPaletteProduct(id: number) {
  const same = pending.value?.kind === 'product' && pending.value.id === id
  pending.value = same ? null : { kind: 'product', id }
}

function moveSelected() {
  if (!selected.value) return
  pending.value = { kind: 'slot', key: selected.value.key }
  if (!isWide.value) selectedKey.value = null
}

const pendingText = computed(() => {
  const placement = pending.value
  if (!placement) return null
  if (placement.kind === 'product') return `Pilih slot untuk ${products.value.get(placement.id)?.name ?? 'produk ini'}.`
  return `Pilih slot tujuan untuk isi slot ${rows.value.find((row) => row.key === placement.key)?.slot ?? ''}.`
})

function undo() {
  rack.undo()
  addReferenceSlots()
}

function restoreStart() {
  rack.restoreStart()
  addReferenceSlots()
  notify('Semua slot dikembalikan ke susunan awal. Klik ikon undo untuk membatalkan.')
}

function replaceRows(upload: TemplateUpload) {
  rack.replace(upload.slots)
  addReferenceSlots()
}

const selectedProduct = computed(() => products.value.get(selected.value?.product_id ?? 0))
const selectedOnMachine = computed(() => referenceBySlot.value.has(selected.value?.slot ?? 0))
const selectedReference = computed(() => {
  const row = selected.value
  if (!row || !differs(row)) return null
  const there = referenceBySlot.value.get(row.slot ?? 0)
  if (!there) return `Slot ini tidak terisi di ${referenceCode.value}.`
  const promo = there.promo_price ? `, promo ${formatRupiah(there.promo_price)}` : ''
  return `Di ${referenceCode.value}: ${there.product}, kapasitas ${there.capacity}${promo}.`
})

const slotEditorProps = computed(() => ({
  row: selected.value!,
  product: selectedProduct.value,
  error: errors.value.get(selected.value!.key),
  reference: selectedReference.value,
  removable: !selectedOnMachine.value,
}))
function removeSelected() {
  if (!selected.value) return
  const { key, slot } = selected.value
  rack.remove(key)
  notify(`Slot ${slot ?? ''} dihapus. Kembalikan lewat ikon undo atau Tambah Slot.`)
}

const addableSlots = computed(() =>
  missingSlots(
    machineType.value,
    rows.value.map((row) => row.slot ?? 0),
  ),
)
function addSlot(event: Event) {
  const select = event.target as HTMLSelectElement
  const slot = Number(select.value)
  select.value = '' // back to its label, ready for the next one
  if (!slot) return
  rack.addSlots([slot])
  notify(`Slot ${slot} ditambahkan.`)
}

const slotEditorEvents = {
  update: (change: Partial<TemplateSlotRow>) => selected.value && rack.update(selected.value.key, change),
  pickProduct: () => (pickingKey.value = selectedKey.value),
  move: moveSelected,
  duplicate: () => selected.value && rack.duplicate(selected.value.key),
  clear: () => selected.value && rack.place(selected.value.key, null),
  remove: removeSelected,
}

const pickingKey = ref<number | null>(null)
const pickingProductId = computed(() => rows.value.find((row) => row.key === pickingKey.value)?.product_id ?? null)
function pickProduct(productId: number) {
  if (pickingKey.value !== null) rack.place(pickingKey.value, productId)
  pickingKey.value = null
}

function cancelPending(event: KeyboardEvent) {
  if (event.key === 'Escape') pending.value = null
}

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
  if (!filledRows.value.length) {
    notify('Isi minimal 1 slot dengan produk.', 'error')
    return false
  }
  if (errors.value.size) {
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
    machine_type: machineType.value,
    ref_vmcode: referenceCode.value,
    // checkInput made sure nothing is missing.
    slots: filledRows.value.map((row) => ({
      slot: Number(row.slot),
      product_id: Number(row.product_id),
      capacity: Number(row.capacity),
      promo_price: row.promo_price ?? 0,
    })),
  }
  saving.value = true
  try {
    const template = await (id === null
      ? createTemplate(input, clientId.value)
      : updateTemplate(id, input, clientId.value))
    if (request !== requestId) return // the user left, or opened another template
    markSaved(template)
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
    await downloadPlanogramXlsx(filledRows.value, products.value, name.value)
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
onMounted(() => {
  window.addEventListener('beforeunload', warnBeforeUnload)
  window.addEventListener('keydown', cancelPending)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warnBeforeUnload)
  window.removeEventListener('keydown', cancelPending)
  referenceRequest++
  requestId++ // a response arriving after the page closed is ignored
})

const title = computed(() => (props.id === 'baru' ? 'Template Baru' : 'Ubah Template'))
const breadcrumb = computed(() => [
  { label: 'Draft Planogram', to: router.resolve(listLink.value).fullPath },
  { label: title.value },
])
const textButton =
  'min-h-11 rounded-lg px-2 font-semibold text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50'
const saveState = computed(() => {
  if (dirty.value) return 'Perubahan belum disimpan'
  return templateId.value === null ? 'Belum disimpan' : `Versi ${version.value} · semua perubahan tersimpan`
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
      <!-- Closed while saving: what is on screen then is what gets saved. -->
      <p v-if="frozen" class="rounded-2xl bg-info-bg p-4 font-inter text-sm text-info-text">
        Template ini dibekukan oleh tim Smartven, jadi tidak bisa diubah. Hubungi CS untuk membukanya.
      </p>
      <fieldset :disabled="saving || frozen" class="flex min-w-0 flex-col gap-4 font-inter">
        <section class="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card md:p-6 xl:flex-row xl:items-end">
          <div class="grid min-w-0 flex-1 gap-4 md:grid-cols-2">
            <label class="flex min-w-0 flex-col gap-1.5" data-tour="template-name">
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
            <label class="flex min-w-0 flex-col gap-1.5" data-tour="template-machine">
              <span class="text-sm font-medium text-ink">Mesin Acuan ({{ machineTypeLabel(machineType) }})</span>
              <AppSelect
                :model-value="referenceCode"
                class="h-11 w-full min-w-0 rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
                @update:model-value="loadReference($event ?? null)"
              >
                <option :value="null">Tanpa mesin acuan</option>
                <option v-for="option in machineOptions" :key="option.code" :value="option.code">{{ option.label }}</option>
              </AppSelect>
            </label>
          </div>
          <div class="flex gap-3 max-md:*:flex-1" data-tour="template-excel">
            <TemplateExcelUpload
              replaces
              :load-products="productsForUpload"
              @upload="replaceRows"
              @error="notify($event, 'error')"
            />
            <AppButton
              class="justify-center max-lg:min-h-11"
              :disabled="!filledRows.length || downloading"
              @click="download"
            >
              Download
            </AppButton>
          </div>
        </section>
        <p v-if="machinesFailed" role="alert" class="text-sm text-ink">
          Daftar mesin gagal dimuat.
          <button type="button" :class="textButton" @click="loadMachines">Coba lagi</button>
        </p>
        <p v-if="referenceState === 'failed'" role="alert" class="text-sm text-ink">
          Susunan mesin {{ referenceCode }} gagal dimuat.
          <button type="button" :class="textButton" @click="loadReference(referenceCode)">Coba lagi</button>
        </p>

        <div class="grid items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_260px]">
          <ProductPalette
            v-if="isDesktop"
            data-tour="template-products"
            class="sticky top-4 max-h-[calc(100vh-7.5rem)]"
            :products="availableProducts"
            :active-id="pending?.kind === 'product' ? pending.id : null"
            :loading="catalogueState === 'loading'"
            :error="catalogueError"
            :disabled="saving || frozen"
            @pick="pickPaletteProduct"
            @clear-slot="rack.place($event, null)"
            @retry="retryCatalogue"
          />

          <section class="min-w-0 rounded-2xl border border-line bg-surface p-2 shadow-card md:p-4" data-tour="page-content">
            <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink">
              <p>
                <strong class="font-semibold text-ink-black">{{ filledRows.length }}</strong> dari {{ rows.length }} slot terisi
              </p>
              <p v-if="errors.size" class="max-md:order-1 font-semibold text-critical-text">{{ errors.size }} perlu diperbaiki</p>
              <p v-if="referenceState === 'loading'" role="status" class="max-md:order-1">Memuat susunan {{ referenceCode }}…</p>
              <p v-else-if="referenceCode && referenceState === 'idle' && !referenceSlots.length" class="max-md:order-1">
                {{ referenceCode }} belum punya planogram.
              </p>
              <p v-else-if="changedCount" class="max-md:order-1 flex items-center gap-1.5">
                <span class="size-3 rounded-sm border border-warning-accent bg-warning-bg" aria-hidden="true" />
                {{ changedCount }} slot beda dari {{ referenceCode }}
                <button type="button" :class="textButton" @click="copyReference">Samakan</button>
              </p>
              <div class="ml-auto flex gap-2">
                <button
                  type="button"
                  aria-label="Urungkan aksi terakhir"
                  title="Urungkan aksi terakhir"
                  class="flex size-11 items-center justify-center rounded-lg hover:bg-selected-bg focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-not-allowed disabled:bg-transparent disabled:opacity-40"
                  :disabled="!canUndo"
                  @click="undo"
                >
                  <AppIcon name="line-undo" />
                </button>
                <button type="button" :class="textButton" :disabled="!canRestore" @click="restoreStart">Reset Semua</button>
              </div>
            </div>

            <!-- Stays in view: the target may be further down the rack. -->
            <div
              v-if="pendingText"
              role="status"
              class="sticky top-2 z-10 mb-3 flex items-center justify-between gap-3 rounded-xl bg-selected-bg px-3 py-1 text-sm text-selected-text shadow-card max-lg:top-16"
            >
              {{ pendingText }}
              <button type="button" class="min-h-11 shrink-0 px-2 font-semibold hover:underline" @click="pending = null">
                Batal
              </button>
            </div>

            <SlotRack
              :tiles="tiles"
              :machine-type="machineType"
              :selected-key="selectedKey"
              :locked="saving || frozen"
              @pick="pickSlot"
              @drop="drop"
            />

            <div class="mt-3 flex gap-3 *:flex-1 *:justify-center *:max-lg:min-h-11">
              <select
                aria-label="Tambah slot"
                class="min-w-0 cursor-pointer rounded-xl border border-line bg-surface px-4 text-center text-sm font-medium text-ink shadow-hairline hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
                @change="addSlot"
              >
                <option value="">Tambah Slot</option>
                <option v-for="slot in addableSlots" :key="slot" :value="slot">Slot {{ slot }}</option>
              </select>
              <AppButton @click="rack.addSlots(nextShelf(machineType, rack.lastSlot()))">Tambah Rak</AppButton>
            </div>
          </section>

          <section
            v-if="isWide"
            class="sticky top-4 rounded-2xl border border-line bg-surface p-4 shadow-card"
            aria-label="Detail slot"
          >
            <h2 class="mb-3 text-sm font-bold text-ink-black">{{ selected ? `Slot ${selected.slot ?? ''}` : 'Detail slot' }}</h2>
            <SlotEditor v-if="selected" v-bind="slotEditorProps" v-on="slotEditorEvents" />
            <p v-else class="text-sm text-ink">
              Seret produk ke slot untuk mengisinya, atau seret slot ke slot lain untuk bertukar isi. Seret slot ke daftar
              produk untuk mengosongkannya. Klik slot untuk mengubah detailnya.
            </p>
          </section>
        </div>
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
          :disabled="saving || frozen || (templateId !== null && !dirty)"
          @click="save"
        >
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </template>

    <AppModal
      :open="!isWide && selected !== null && pickingKey === null"
      :title="`Slot ${selected?.slot ?? ''}`"
      width="w-[460px]"
      @close="selectedKey = null"
    >
      <SlotEditor v-if="selected" v-bind="slotEditorProps" v-on="slotEditorEvents" />
    </AppModal>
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
