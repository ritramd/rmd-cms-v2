<script setup lang="ts">
// Figma: 6.2-D-Ubah Detail SKU (1097:25348) and legacy add-product.vue / edit-product.vue. Mobile 1097:58755.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { storageUrl } from '@/config/env'
import type { PlanogramItem, PlanogramPayload, PlanogramProductOption } from '@/types/planogram'
import { formatCurrencyInput, formatRupiah, parseCurrencyInput } from '@/utils/format'
import { machinePrice } from '@/utils/planogram'

const props = withDefaults(
  defineProps<{
    open: boolean
    item: PlanogramItem | null
    products: PlanogramProductOption[]
    loadingProducts?: boolean
    busy?: boolean
    error?: string | null
  }>(),
  {
    loadingProducts: false,
    busy: false,
    error: null,
  },
)

const emit = defineEmits<{
  close: []
  save: [payload: PlanogramPayload]
}>()

const { isMobile } = useBreakpoint()
const productId = ref<number | null>(null)
const promoText = ref('0')
const slotText = ref('1')
const capacityText = ref('1')
const stockText = ref('0')
const validationError = ref<string | null>(null)

// Product searchable picker state
const pickerOpen = ref(false)
const productSearch = ref('')
const pickerRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const selectedImgError = ref(false)
const optionImgErrors = ref<Record<number, boolean>>({})

const isEdit = computed(() => props.item !== null)
const modalTitle = computed(() =>
  props.item ? `Ubah Detail SKU #${props.item.sku}` : 'Tambah Produk Planogram',
)

const selectedProduct = computed<PlanogramProductOption | null>(() => {
  if (!productId.value) return null
  const found = props.products.find((p) => p.id === productId.value)
  if (found) return found
  if (props.item && props.item.product_id === productId.value) {
    return {
      id: props.item.product_id,
      name: props.item.name || props.item.product,
      display_name: props.item.display_name || props.item.product,
      sku: props.item.sku,
      price: props.item.price,
      photo: props.item.photo ?? null,
    }
  }
  return null
})

const selectedPhotoUrl = computed(() =>
  selectedImgError.value ? null : storageUrl(selectedProduct.value?.photo),
)

const filteredProducts = computed(() => {
  const q = productSearch.value.trim().toLowerCase()
  if (!q) return props.products
  return props.products.filter(
    (p) =>
      p.display_name.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q),
  )
})

const promoValue = computed(() => parseCurrencyInput(promoText.value))

/** The price now on the machine in this slot, and the one this form would give it. */
const currentPrice = computed(() => (props.item ? machinePrice(props.item) : null))
const nextPrice = computed(() =>
  selectedProduct.value ? machinePrice({ price: selectedProduct.value.price, promo_price: promoValue.value }) : null,
)
const prices = computed(() => [
  ...(props.item ? [{ label: 'Harga saat ini di mesin', value: currentPrice.value }] : []),
  { label: 'Harga normal produk', value: selectedProduct.value?.price ?? null },
  { label: props.item ? 'Harga setelah disimpan' : 'Harga di mesin', value: nextPrice.value },
])

watch(
  () => [props.open, props.item] as const,
  ([isOpen, current]) => {
    if (!isOpen) {
      pickerOpen.value = false
      return
    }
    validationError.value = null
    pickerOpen.value = false
    productSearch.value = ''
    selectedImgError.value = false
    if (current) {
      productId.value = current.product_id
      const p = Math.max(0, Number(current.promo_price) || 0)
      promoText.value = p > 0 ? formatCurrencyInput(p) : '0'
      slotText.value = String(Math.max(1, Number(current.slot) || 1))
      capacityText.value = String(Math.max(1, Number(current.capacity) || 1))
      stockText.value = String(Math.max(0, Number(current.stock) || 0))
    } else {
      productId.value = props.products[0]?.id ?? null
      promoText.value = '0'
      slotText.value = '1'
      capacityText.value = '1'
      stockText.value = '0'
    }
  },
  { immediate: true },
)

watch(
  () => props.products,
  (list) => {
    if (props.open && !isEdit.value && productId.value === null && list.length > 0) {
      productId.value = list[0].id
    }
  },
)

function togglePicker() {
  if (props.busy) return
  pickerOpen.value = !pickerOpen.value
  if (pickerOpen.value) {
    productSearch.value = ''
    void nextTick(() => searchInputRef.value?.focus())
  }
}

function selectProduct(option: PlanogramProductOption) {
  productId.value = option.id
  selectedImgError.value = false
  pickerOpen.value = false
  validationError.value = null
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!pickerOpen.value) return
  const target = event.target as Node | null
  if (pickerRef.value && target && !pickerRef.value.contains(target)) {
    pickerOpen.value = false
  }
}

onMounted(() => document.addEventListener('pointerdown', onDocumentPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointerDown))

function onPromoInput(event: Event) {
  const target = event.target as HTMLInputElement
  const digits = target.value.replace(/[^0-9]/g, '')
  if (!digits) {
    promoText.value = ''
    target.value = ''
    return
  }
  const numeric = parseInt(digits, 10)
  const formatted = numeric > 0 ? formatCurrencyInput(numeric) : '0'
  promoText.value = formatted
  target.value = formatted
}

function onPromoBlur() {
  if (!promoText.value.trim()) promoText.value = '0'
}

function stepPromo(delta: number) {
  const next = Math.max(0, promoValue.value + delta)
  promoText.value = next > 0 ? formatCurrencyInput(next) : '0'
}

const integerFields = [
  { key: 'slot', id: 'planogram-slot', label: 'Slot', min: 1 },
  { key: 'capacity', id: 'planogram-capacity', label: 'Kapasitas', min: 1 },
  { key: 'stock', id: 'planogram-stock', label: 'Stok', min: 0 },
] as const

type IntegerFieldKey = (typeof integerFields)[number]['key']

function getFieldText(target: IntegerFieldKey): string {
  if (target === 'slot') return slotText.value
  if (target === 'capacity') return capacityText.value
  return stockText.value
}

function setFieldText(target: IntegerFieldKey, value: string) {
  if (target === 'slot') slotText.value = value
  else if (target === 'capacity') capacityText.value = value
  else stockText.value = value
}

function getFieldNumeric(target: IntegerFieldKey, fallback: number): number {
  const text = getFieldText(target).trim()
  return text ? parseInt(text, 10) : fallback
}

function onIntInput(target: IntegerFieldKey, event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/[^0-9]/g, '')
  setFieldText(target, digits)
  input.value = digits
}

function onIntBlur(target: IntegerFieldKey, min: number) {
  const text = getFieldText(target).trim()
  const numeric = text ? Math.max(min, parseInt(text, 10)) : min
  setFieldText(target, String(numeric))
}

function stepNumber(target: IntegerFieldKey, min: number, delta: number) {
  const current = getFieldNumeric(target, min)
  const next = Math.max(min, current + delta)
  setFieldText(target, String(next))
}

function handleSave() {
  if (!productId.value) {
    validationError.value = 'Pilih produk terlebih dahulu.'
    return
  }
  const slotNum = slotText.value.trim() ? parseInt(slotText.value, 10) : NaN
  const capacityNum = capacityText.value.trim() ? parseInt(capacityText.value, 10) : NaN
  const stockNum = stockText.value.trim() ? parseInt(stockText.value, 10) : NaN

  if (!Number.isFinite(slotNum) || slotNum < 1) {
    validationError.value = 'Slot harus diisi dengan angka minimal 1.'
    return
  }
  if (!Number.isFinite(capacityNum) || capacityNum < 1) {
    validationError.value = 'Kapasitas harus diisi dengan angka minimal 1.'
    return
  }
  if (!Number.isFinite(stockNum) || stockNum < 0) {
    validationError.value = 'Stok harus diisi dengan angka minimal 0.'
    return
  }
  validationError.value = null
  emit('save', {
    product_id: productId.value,
    promo: promoValue.value,
    slot: slotNum,
    capacity: capacityNum,
    stock: stockNum,
  })
}

function requestClose() {
  if (!props.busy) emit('close')
}
</script>

<template>
  <AppModal :open="open" :title="modalTitle" width="w-[900px]" tall :busy="busy" @close="requestClose">
    <form class="space-y-6 font-inter max-md:flex max-md:min-h-full max-md:flex-col" @submit.prevent="handleSave">
      <!-- Pilih Item (Figma 1097:25707) -->
      <div ref="pickerRef" class="relative flex flex-col gap-2">
        <label class="text-xs font-bold tracking-[0.8px] text-ink uppercase">
          Pilih Item
        </label>

        <button
          type="button"
          class="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-left shadow-2xs transition focus-visible:border-action-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-hover/20"
          :disabled="busy"
          @click="togglePicker"
        >
          <span class="flex min-w-0 flex-1 items-center gap-3">
            <span class="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-surface-muted p-0.5">
              <img
                v-if="selectedPhotoUrl"
                :src="selectedPhotoUrl"
                :alt="selectedProduct?.display_name ?? 'Produk'"
                class="size-full object-contain"
                @error="selectedImgError = true"
              />
              <AppIcon v-else name="package" class="size-5 text-ink" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-ink-black">
                {{ selectedProduct ? selectedProduct.display_name : loadingProducts ? 'Memuat produk…' : 'Pilih Produk' }}
              </span>
              <span class="block truncate text-xs text-ink">
                {{ selectedProduct ? `${selectedProduct.sku} · ${selectedProduct.name}` : 'Klik untuk memilih item' }}
              </span>
            </span>
          </span>
          <AppIcon
            name="line-chevron-down"
            class="size-4 shrink-0 text-ink transition-transform"
            :class="pickerOpen && 'rotate-180'"
          />
        </button>

        <!-- Searchable Product Options Panel -->
        <div
          v-if="pickerOpen"
          class="rounded-xl border border-line bg-surface p-2 shadow-card"
          @keydown.esc.stop="pickerOpen = false"
        >
          <div class="relative mb-2">
            <AppIcon
              name="search-sm"
              class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink"
            />
            <input
              ref="searchInputRef"
              v-model="productSearch"
              type="search"
              placeholder="Cari nama produk atau No. SKU..."
              class="w-full rounded-lg border border-control-border bg-surface-muted py-2 pr-3 pl-9 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:bg-surface"
            />
          </div>

          <div class="max-h-48 overflow-y-auto divide-y divide-line">
            <p v-if="loadingProducts" class="py-6 text-center text-xs text-ink">
              Memuat daftar produk…
            </p>
            <p v-else-if="!filteredProducts.length" class="py-6 text-center text-xs text-ink">
              Tidak ada produk yang cocok.
            </p>
            <button
              v-for="option in filteredProducts"
              v-else
              :key="option.id"
              type="button"
              class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-selected-bg/60"
              :class="option.id === productId && 'bg-selected-bg'"
              @click="selectProduct(option)"
            >
              <span class="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-surface p-0.5">
                <img
                  v-if="!optionImgErrors[option.id] && storageUrl(option.photo)"
                  :src="storageUrl(option.photo) ?? ''"
                  :alt="option.display_name"
                  class="size-full object-contain"
                  @error="optionImgErrors[option.id] = true"
                />
                <AppIcon v-else name="package" class="size-4 text-ink" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium text-ink-black">{{ option.display_name }}</span>
                <span class="block truncate text-xs text-ink">{{ option.sku }} · {{ option.name }}</span>
              </span>
              <span class="shrink-0 text-sm font-semibold text-ink-black tabular-nums">{{ formatRupiah(option.price) }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Not in Figma: what the buyer pays, next to the promo that changes it. -->
      <dl
        class="grid gap-px overflow-hidden rounded-lg border border-line bg-line tabular-nums max-md:grid-cols-1"
        :class="prices.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'"
      >
        <div v-for="row in prices" :key="row.label" class="bg-canvas px-4 py-3 max-md:flex max-md:items-center max-md:justify-between max-md:gap-3">
          <dt class="text-xs font-medium text-ink">{{ row.label }}</dt>
          <dd class="text-base font-bold text-ink-black md:mt-1">{{ row.value === null ? '-' : formatRupiah(row.value) }}</dd>
        </div>
      </dl>

      <!-- Numeric stepper inputs grid (Figma 1097:25733, 1097:25776) -->
      <div class="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
        <!-- Promo (Rp) -->
        <div class="flex flex-col gap-2">
          <label for="planogram-promo" class="text-xs font-bold tracking-[0.8px] text-ink uppercase">
            Promo (Rp)
          </label>
          <div class="flex items-center gap-3">
            <button
              type="button"
              aria-label="Kurangi promo"
              :disabled="busy || promoValue <= 0"
              class="flex size-8 shrink-0 items-center justify-center rounded-lg text-lg max-md:size-11 max-md:border max-md:border-line font-semibold text-ink-black hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
              @click="stepPromo(-1000)"
            >
              −
            </button>
            <input
              id="planogram-promo"
              :value="promoText"
              type="text"
              inputmode="numeric"
              :disabled="busy"
              class="h-10 w-full rounded-lg max-md:h-11 border border-control-border bg-surface px-3 text-center text-sm font-medium text-ink-black outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20 tabular-nums"
              @input="onPromoInput"
              @blur="onPromoBlur"
            />
            <button
              type="button"
              aria-label="Tambah promo"
              :disabled="busy"
              class="flex size-8 shrink-0 items-center justify-center rounded-lg text-lg max-md:size-11 max-md:border max-md:border-line font-semibold text-ink-black hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
              @click="stepPromo(1000)"
            >
              +
            </button>
          </div>
        </div>

        <!-- Slot, Kapasitas, Stok -->
        <div v-for="field in integerFields" :key="field.key" class="flex flex-col gap-2">
          <label :for="field.id" class="text-xs font-bold tracking-[0.8px] text-ink uppercase">
            {{ field.label }}
          </label>
          <div class="flex items-center gap-3">
            <button
              type="button"
              :aria-label="`Kurangi ${field.label.toLowerCase()}`"
              :disabled="busy || getFieldNumeric(field.key, field.min) <= field.min"
              class="flex size-8 shrink-0 items-center justify-center rounded-lg text-lg max-md:size-11 max-md:border max-md:border-line font-semibold text-ink-black hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
              @click="stepNumber(field.key, field.min, -1)"
            >
              −
            </button>
            <input
              :id="field.id"
              :value="getFieldText(field.key)"
              type="text"
              inputmode="numeric"
              :disabled="busy"
              class="h-10 w-full rounded-lg max-md:h-11 border border-control-border bg-surface px-3 text-center text-sm font-medium text-ink-black outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20 tabular-nums"
              @input="onIntInput(field.key, $event)"
              @blur="onIntBlur(field.key, field.min)"
            />
            <button
              type="button"
              :aria-label="`Tambah ${field.label.toLowerCase()}`"
              :disabled="busy"
              class="flex size-8 shrink-0 items-center justify-center rounded-lg text-lg max-md:size-11 max-md:border max-md:border-line font-semibold text-ink-black hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
              @click="stepNumber(field.key, field.min, 1)"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <p v-if="validationError || error" role="alert" class="max-md:hidden text-sm font-medium text-offline-text">
        {{ validationError || error }}
      </p>

      <!-- Footer actions -->
      <div class="sheet-footer flex items-center justify-end gap-3 pt-2 max-md:mt-auto max-md:pt-3">
        <SheetError :message="validationError || error" />
        <button
          type="button"
          class="rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-muted disabled:opacity-50"
          :disabled="busy"
          @click="requestClose"
        >
          {{ isMobile ? 'Batal' : 'Cancel' }}
        </button>
        <button
          type="submit"
          class="rounded-xl bg-action px-6 py-2.5 text-sm font-bold text-white shadow-primary transition hover:bg-action-hover active:bg-action-pressed disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="busy"
        >
          {{ busy ? 'Menyimpan…' : isMobile ? 'Simpan' : 'Save' }}
        </button>
      </div>
    </form>
  </AppModal>
</template>
