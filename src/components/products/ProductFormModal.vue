<script setup lang="ts">
// Figma: Tambah / Edit Produk modal (1097:23067). One form for both; the title and submit label follow the mode.
import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import uploadIcon from '@/assets/form/upload.svg'
import ProductPickerModal from '@/components/planogram-template/ProductPickerModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { storageUrl } from '@/config/env'
import { ApiError } from '@/services/api'
import { canEditInternalName, fetchMasterProducts, saveProduct } from '@/services/products'
import type { ProductCategory, ProductFormValues, ProductRecord } from '@/types/product'
import { formatCurrencyInput, parseCurrencyInput } from '@/utils/format'
import { fieldClass, fieldLabelClass, fieldStateClass } from './formStyles'

const props = defineProps<{
  open: boolean
  /** null → Tambah Produk, a record → Edit Produk */
  product: ProductRecord | null
  categories: ProductCategory[]
}>()

const emit = defineEmits<{
  close: []
  saved: [message: string, formValues?: ProductFormValues]
}>()

const DISPLAY_NAME_MAX = 20
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/jpg']

const fileInput = ref<HTMLInputElement | null>(null)

const isEdit = computed(() => props.product !== null)
const title = computed(() => (isEdit.value ? 'Edit Produk' : 'Tambah Produk'))
const submitLabel = computed(() => (isEdit.value ? 'Simpan Perubahan' : 'Buat Produk'))
const showInternalName = canEditInternalName()

const form = reactive<ProductFormValues>({ categoryId: null, sku: '', displayName: '', name: '', price: null, file: null })
const touched = ref(false)
const submitting = ref(false)
const submitError = ref<string | null>(null)
const dragging = ref(false)
const previewUrl = ref<string | null>(null)

// Tambah Produk first asks: copy a master catalogue product (then change its price or names) or start empty.
const choosing = ref(false)
const master = ref<ProductRecord | null>(null)
const masters = shallowRef<ProductRecord[]>([])
const pickerOpen = ref(false)
const mastersLoading = ref(false)
const mastersError = ref<string | null>(null)
const masterOptions = computed(() =>
  masters.value.map((p) => ({
    id: p.id,
    name: p.display_name || p.name || '-',
    sku: p.sku ?? '',
    price: Number(p.price ?? 0),
    photo: p.photo,
  })),
)

async function loadMasters() {
  mastersLoading.value = true
  mastersError.value = null
  try {
    masters.value = await fetchMasterProducts()
  } catch (err) {
    mastersError.value = err instanceof ApiError ? err.message : 'Gagal memuat katalog master.'
  } finally {
    mastersLoading.value = false
  }
}

function openPicker() {
  pickerOpen.value = true
  if (!masters.value.length && !mastersLoading.value) void loadMasters()
}

function pickMaster(id: number) {
  const p = masters.value.find((m) => m.id === id)
  if (!p) return
  pickerOpen.value = false
  choosing.value = false
  master.value = p
  // A category this account can't see would leave the select blank but valid.
  form.categoryId = props.categories.some((c) => c.id === p.category_id) ? p.category_id : null
  form.sku = '' // left empty, the backend gives the copy its own
  form.displayName = p.display_name ?? ''
  // Hidden for clients: left empty, it follows the display name they save.
  form.name = showInternalName ? form.displayName : ''
  form.price = null // the client's own; a filled-in master price was saved by mistake
  form.file = null
  setPreview(null)
  touched.value = false
  submitError.value = null
}

function reset() {
  const p = props.product
  form.categoryId = p?.category_id ?? null
  form.sku = p?.sku ?? ''
  form.displayName = p?.display_name ?? ''
  form.name = p?.name ?? ''
  form.price = p?.price === null || p?.price === undefined ? null : Number(p.price)
  form.file = null
  master.value = null
  choosing.value = !isEdit.value
  pickerOpen.value = false
  touched.value = false
  submitError.value = null
  setPreview(null)
}

function setPreview(file: File | null) {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = file ? URL.createObjectURL(file) : null
}

const currentPhoto = computed(() => previewUrl.value ?? storageUrl((props.product ?? master.value)?.photo))

const displayPrice = computed({
  get: () => formatCurrencyInput(form.price),
  set: (val: string) => {
    const parsed = parseCurrencyInput(val)
    form.price = parsed > 0 ? parsed : null
  },
})

const displayNameTooLong = computed(() => form.displayName.length > DISPLAY_NAME_MAX)

const errors = computed(() => ({
  categoryId: !form.categoryId,
  sku: !master.value && !form.sku.trim(),
  // Older products may already exceed the limit (v1 only capped typing), so only block a changed name.
  displayName:
    !form.displayName.trim() || (displayNameTooLong.value && form.displayName !== (props.product ?? master.value)?.display_name),
  name: showInternalName && !form.name.trim(),
  price: !form.price || form.price <= 0,
  // A photo is required to create a product (backend rejects it otherwise); optional when editing or copying a master.
  file: !isEdit.value && !master.value && !form.file,
}))
const invalid = (field: keyof ProductFormValues) => touched.value && errors.value[field]

function pickFile(file: File | undefined) {
  if (!file) return
  if (!ACCEPTED_TYPES.includes(file.type)) {
    submitError.value = 'Format foto harus PNG atau JPG.'
    return
  }
  submitError.value = null
  form.file = file
  setPreview(file)
}

/** A stand-in photo, so a product without one can already go into a planogram (UAT 2026-12-30). */
function usePlaceholder() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 600
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#eef1f5'
  ctx.fillRect(0, 0, 600, 600)
  ctx.fillStyle = '#5b6472'
  ctx.textAlign = 'center'
  ctx.font = 'bold 56px sans-serif'
  ctx.fillText('Foto menyusul', 300, 320)
  canvas.toBlob((blob) => {
    if (blob && props.open) pickFile(new File([blob], 'foto-menyusul.png', { type: 'image/png' }))
  }, 'image/png')
}

function onDrop(event: DragEvent) {
  dragging.value = false
  pickFile(event.dataTransfer?.files[0])
}

async function submit() {
  touched.value = true
  submitError.value = null
  if (Object.values(errors.value).some(Boolean)) {
    submitError.value = 'Lengkapi semua kolom yang wajib diisi.'
    return
  }
  submitting.value = true
  try {
    const message = await saveProduct(form, props.categories, props.product, master.value?.id)
    emit('saved', message, { ...form })
  } catch (err) {
    submitError.value = err instanceof ApiError ? err.message : 'Gagal menyimpan produk.'
  } finally {
    submitting.value = false
  }
}

function close() {
  if (!submitting.value) emit('close')
}

watch(
  () => props.open,
  (open) => {
    if (open) reset()
  },
)

onBeforeUnmount(() => setPreview(null))

const fieldState = fieldStateClass
const labelClass = fieldLabelClass
const choiceClass =
  'flex min-h-32 flex-col justify-center gap-2 rounded-2xl border-2 border-control-border bg-surface-muted p-5 text-left font-inter transition-colors hover:border-action-hover hover:bg-selected-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover'
</script>

<template>
  <AppModal :open="open" :title="title" :busy="submitting" @close="close">
    <div v-if="choosing" class="grid gap-4 sm:grid-cols-2">
      <button type="button" :class="choiceClass" @click="openPicker">
        <span class="text-base font-bold text-ink-black">Pilih dari Katalog Produk</span>
        <span class="text-sm text-ink">Foto dan nama sudah terisi, SKU dibuat otomatis. Tinggal isi harga.</span>
      </button>
      <button type="button" :class="choiceClass" @click="choosing = false">
        <span class="text-base font-bold text-ink-black">Buat Sendiri</span>
        <span class="text-sm text-ink">Isi data produk dan upload foto sendiri.</span>
      </button>
    </div>
    <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <div class="flex flex-col gap-6">
        <div v-if="master" class="flex flex-wrap items-center gap-3">
          <AppButton :disabled="submitting" @click="openPicker">Ganti Produk</AppButton>
          <span class="min-w-0 flex-1 font-inter text-xs text-ink">
            Disalin dari katalog: {{ master.display_name || master.name }}. Isi harga, dan ubah nama bila perlu.
          </span>
        </div>

        <label class="flex flex-col gap-1">
          <span :class="labelClass">Pilih Kategori</span>
          <AppSelect
            v-model="form.categoryId"
            :class="[fieldClass, fieldState(invalid('categoryId'))]"
          >
            <option :value="null" disabled>Pilih Kategori</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.category }}</option>
          </AppSelect>
        </label>

        <label class="flex flex-col gap-1">
          <span :class="labelClass">SKU</span>
          <input v-model="form.sku" type="text" :placeholder="master ? 'Dibuat otomatis' : 'Masukkan No. SKU'" :class="[fieldClass, fieldState(invalid('sku'))]" />
        </label>

        <label class="flex flex-col gap-1">
          <span :class="labelClass">Nama Display</span>
          <input
            v-model="form.displayName"
            type="text"
            :maxlength="DISPLAY_NAME_MAX"
            placeholder="Isi nama display"
            :class="[fieldClass, fieldState(invalid('displayName'))]"
          />
          <span
            class="font-inter text-[10px]/[15px] font-medium"
            :class="displayNameTooLong ? 'text-critical-text' : 'text-ink'"
          >
            Maksimal {{ DISPLAY_NAME_MAX }} Karakter · {{ form.displayName.length }}/{{ DISPLAY_NAME_MAX }}
          </span>
        </label>

        <div class="grid gap-4" :class="showInternalName ? 'sm:grid-cols-2' : ''">
          <label v-if="showInternalName" class="flex flex-col gap-1">
            <span :class="labelClass">Nama Internal</span>
            <input v-model="form.name" type="text" placeholder="Isi nama internal" :class="[fieldClass, fieldState(invalid('name'))]" />
          </label>
          <label class="flex flex-col gap-1">
            <span :class="labelClass">Harga</span>
            <span class="relative">
              <span class="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center font-inter text-xs font-medium text-ink">
                Rp
              </span>
              <input
                v-model="displayPrice"
                type="text"
                inputmode="numeric"
                placeholder="0"
                class="pl-[51px]"
                :class="[fieldClass, fieldState(invalid('price'))]"
                @blur="($event.target as HTMLInputElement).value = displayPrice"
              />
            </span>
          </label>
        </div>

        <div class="flex flex-col gap-1">
          <span :class="labelClass">Upload Foto</span>
          <button
            type="button"
            class="flex h-[210px] flex-col items-center justify-center gap-1 rounded-[20px] border-2 border-dashed p-1 transition-colors focus-visible:outline-2 focus-visible:outline-action-hover"
            :class="[
              dragging ? 'border-selected-accent bg-selected-bg' : 'bg-surface-muted',
              invalid('file') ? 'border-critical-accent' : dragging ? '' : 'border-control-border',
            ]"
            @click="fileInput?.click()"
            @dragover.prevent="dragging = true"
            @dragleave="dragging = false"
            @drop.prevent="onDrop"
          >
            <template v-if="currentPhoto">
              <img :src="currentPhoto" alt="Foto produk" class="max-h-[140px] max-w-[60%] rounded-lg object-contain" />
              <span class="text-sm font-medium text-ink">{{ form.file?.name ?? 'Foto saat ini' }}</span>
              <span class="text-xs text-ink">Klik atau tarik file lain untuk mengganti</span>
            </template>
            <template v-else>
              <img :src="uploadIcon" alt="" />
              <span class="text-center text-xl font-bold text-ink">
                Tarik dan letakkan file disini, atau klik untuk menambahkan file
              </span>
            </template>
          </button>
          <input
            ref="fileInput"
            type="file"
            :accept="ACCEPTED_TYPES.join(',')"
            class="sr-only"
            tabindex="-1"
            aria-label="Upload foto produk"
            @change="pickFile(($event.target as HTMLInputElement).files?.[0]); ($event.target as HTMLInputElement).value = ''"
            @cancel.stop.prevent
          />
          <AppButton v-if="!currentPhoto" class="self-start" :disabled="submitting" @click="usePlaceholder">
            Belum ada foto? Pakai gambar sementara
          </AppButton>
        </div>
      </div>

      <p v-if="submitError" role="alert" class="max-md:hidden text-sm text-offline-text">{{ submitError }}</p>

      <div class="sheet-footer sticky -bottom-(--modal-pb) -mx-4 md:-mx-6 -mb-(--modal-pb) flex justify-end gap-3 px-4 md:px-6 py-4 border-t border-line/40 bg-surface z-10">
        <SheetError :message="submitError" />
        <AppButton :disabled="submitting" @click="close">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : submitLabel }}
        </AppButton>
      </div>
    </form>
  </AppModal>
  <ProductPickerModal
    :open="pickerOpen"
    :products="masterOptions"
    :selected-id="master?.id ?? null"
    :loading="mastersLoading"
    :error="mastersError"
    @close="pickerOpen = false"
    @retry="loadMasters"
    @select="pickMaster"
  />
</template>
