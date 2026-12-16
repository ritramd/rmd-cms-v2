<script setup lang="ts">
// Figma: 5.15-D-Tambah Konten (1097:19197) & 5.16-D-Tambah Konten With Jadwal (1097:19663)
import { computed, reactive, ref, watch } from 'vue'
import uploadIcon from '@/assets/form/upload.svg'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import { createAdvertisement } from '@/services/advertisements'
import type { Advertisement, AdvertisementClient, AdvertisementSpot } from '@/types/advertisement'
import { scheduleError } from '@/utils/advertisement'

const props = defineProps<{
  open: boolean
  clients: AdvertisementClient[]
}>()

const emit = defineEmits<{
  close: []
  saved: [ad: Advertisement]
}>()

/** `size` is the resolution the API accepts for the spot (px). */
const SPOTS: { value: AdvertisementSpot; label: string; desc: string; size: string }[] = [
  { value: 'header', label: 'Header', desc: 'Banner bagian atas layar', size: '1080 × 500' },
  { value: 'idle', label: 'Idle', desc: 'Layar siaga saat tidak ada transaksi', size: '1080 × 1920' },
  { value: 'footer', label: 'Footer', desc: 'Banner bagian bawah layar', size: '1080 × 160' },
  { value: 'dispense view', label: 'Dispense view', desc: 'Layar saat produk dikeluarkan', size: '1080 × 1920' },
  { value: 'banner promo', label: 'Banner Promo', desc: 'Banner pop-up promosi khusus', size: '1040 × 176' },
]

/** What POST /advertisements takes; anything else would only fail after the whole upload. */
const FILE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4']
const MAX_MB = 25

const form = reactive({
  advertiser: '',
  description: '',
  spot: 'header' as AdvertisementSpot,
  useSchedule: false,
  startDate: '',
  endDate: '',
  startHour: '08:00',
  endHour: '21:00',
})

const spotInfo = computed(() => SPOTS.find((s) => s.value === form.spot) ?? SPOTS[0])

const file = ref<File | null>(null)
const filePreview = ref<string | null>(null)
const isVideo = ref(false)
const isDragging = ref(false)
const busy = ref(false)
const errorMessage = ref<string | null>(null)

watch(
  () => props.open,
  (val) => {
    if (val) {
      resetForm()
      if (props.clients.length > 0) {
        form.advertiser = props.clients[0].name
      }
    }
  },
)

function resetForm() {
  form.advertiser = ''
  form.description = ''
  form.spot = 'header'
  form.useSchedule = false
  form.startDate = ''
  form.endDate = ''
  form.startHour = '08:00'
  form.endHour = '21:00'
  file.value = null
  if (filePreview.value) {
    URL.revokeObjectURL(filePreview.value)
    filePreview.value = null
  }
  isVideo.value = false
  errorMessage.value = null
  busy.value = false
}

function handleFileSelect(selected: File | null) {
  if (!selected) return
  errorMessage.value = null

  // Validate file type
  const type = selected.type
  if (!FILE_TYPES.includes(type)) {
    errorMessage.value = 'Format file tidak didukung. Harap upload gambar (JPG, PNG, GIF) atau video MP4.'
    return
  }

  if (selected.size > MAX_MB * 1024 * 1024) {
    errorMessage.value = `Ukuran file melebihi batas maksimal ${MAX_MB} MB.`
    return
  }

  file.value = selected
  isVideo.value = type.startsWith('video/')
  filePreview.value = URL.createObjectURL(selected)
}

function onFileInputChange(event: Event) {
  const target = event.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    handleFileSelect(target.files[0])
  }
}

function onDrop(event: DragEvent) {
  isDragging.value = false
  if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
    handleFileSelect(event.dataTransfer.files[0])
  }
}

function removeFile() {
  file.value = null
  if (filePreview.value) {
    URL.revokeObjectURL(filePreview.value)
    filePreview.value = null
  }
  isVideo.value = false
}

async function handleSubmit() {
  if (!form.advertiser.trim()) {
    errorMessage.value = 'Pengiklan wajib diisi.'
    return
  }
  if (!form.description.trim()) {
    errorMessage.value = 'Deskripsi konten wajib diisi.'
    return
  }
  if (!file.value) {
    errorMessage.value = 'File media wajib diunggah.'
    return
  }
  const badSchedule = form.useSchedule ? scheduleError(form) : null
  if (badSchedule) {
    errorMessage.value = badSchedule
    return
  }

  busy.value = true
  errorMessage.value = null

  try {
    const fd = new FormData()
    fd.append('advertiser', form.advertiser.trim())
    fd.append('description', form.description.trim())
    fd.append('spot', form.spot)
    fd.append('file', file.value)

    if (form.useSchedule) {
      if (form.startDate) fd.append('start_date', form.startDate)
      if (form.endDate) fd.append('end_date', form.endDate)
      if (form.startHour) fd.append('start_hour', form.startHour)
      if (form.endHour) fd.append('end_hour', form.endHour)
    }

    const created = await createAdvertisement(fd)
    emit('saved', created)
    emit('close')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Gagal mengunggah konten iklan.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open"
    title="Tambah Konten"
    width="w-[900px]"
    tall
    :busy="busy"
    @close="$emit('close')"
  >
    <form class="space-y-6" @submit.prevent="handleSubmit">
      <!-- Error Banner -->
      <div
        v-if="errorMessage"
        role="alert"
        class="max-md:hidden rounded-xl border border-offline-accent bg-offline-bg p-4 text-sm font-semibold text-offline-text"
      >
        {{ errorMessage }}
      </div>

      <!-- Pengiklan & Deskripsi -->
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase tracking-wider text-ink">
            Pengiklan <span class="text-critical-text">*</span>
          </label>
          <div class="relative">
            <input
              v-if="clients.length === 0"
              v-model="form.advertiser"
              type="text"
              placeholder="Masukkan nama pengiklan..."
              class="w-full rounded-xl border border-control-border bg-surface py-2.5 px-3.5 text-sm font-semibold text-ink outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
              required
            />
            <select
              v-else
              v-model="form.advertiser"
              class="w-full appearance-none rounded-xl border border-control-border bg-surface py-2.5 pr-10 pl-3.5 text-sm font-semibold text-ink outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
              required
            >
              <option value="" disabled>Pilih Pengiklan</option>
              <option v-for="c in clients" :key="c.id" :value="c.name">{{ c.name }}</option>
            </select>
            <span
              v-if="clients.length > 0"
              class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-ink"
            >
              <AppIcon name="line-chevron-down" class="size-4" />
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase tracking-wider text-ink">
            Deskripsi Konten <span class="text-critical-text">*</span>
          </label>
          <input
            v-model="form.description"
            type="text"
            placeholder="Contoh: Promo Diskon Hari Kemerdekaan 50%"
            class="w-full rounded-xl border border-control-border bg-surface py-2.5 px-3.5 text-sm font-semibold text-ink outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
            required
          />
        </div>
      </div>

      <!-- Posisi Spot Selector -->
      <div class="flex flex-col gap-2">
        <label class="text-xs font-bold uppercase tracking-wider text-ink">
          Posisi Tayang <span class="text-critical-text">*</span>
        </label>
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          <button
            v-for="s in SPOTS"
            :key="s.value"
            type="button"
            class="flex flex-col items-center justify-center rounded-xl border p-3 text-center transition-all"
            :class="
              form.spot === s.value
                ? 'border-selected-accent bg-selected-bg text-selected-text font-bold ring-2 ring-selected-accent/20 shadow-sm'
                : 'border-line bg-surface text-ink hover:border-control-border'
            "
            @click="form.spot = s.value"
          >
            <span class="text-sm font-bold capitalize">{{ s.label }}</span>
            <span class="mt-1 text-[10px] text-ink">{{ s.desc }}</span>
          </button>
        </div>
      </div>

      <!-- Atur Jadwal Toggle & Fields -->
      <div class="rounded-2xl border border-line bg-surface-muted/30 p-5 max-md:p-4">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 max-md:flex-col max-md:items-start max-md:gap-0.5">
            <span class="text-sm font-bold text-ink">Atur Jadwal Tayang</span>
            <span class="text-xs text-ink">(Opsional - batasi periode atau jam tayang)</span>
          </div>

          <AppSwitch v-model="form.useSchedule" label="Atur jadwal tayang" />
        </div>

        <!-- Conditional Schedule Controls -->
        <div v-if="form.useSchedule" class="mt-4 space-y-4 pt-4 border-t border-line">
          <!-- Attention Banner -->
          <div class="flex items-start gap-3 rounded-xl border border-warning-accent/30 bg-warning-bg/60 p-4 text-xs text-warning-text">
            <AppIcon name="release-alert" class="size-5 shrink-0 mt-0.5 text-warning-text" />
            <div>
              <p class="font-bold">PERHATIAN!</p>
              <p class="mt-0.5 text-ink">
                Jadwal ini akan otomatis menonaktifkan konten saat periode berakhir atau di luar jam operasional yang ditentukan.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <!-- Start Date & Time -->
            <div class="space-y-2">
              <label class="text-xs font-semibold text-ink">Mulai Tayang</label>
              <div class="grid grid-cols-2 gap-2">
                <input
                  v-model="form.startDate"
                  type="date"
                  class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
                />
                <input
                  v-model="form.startHour"
                  type="time"
                  class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
                />
              </div>
            </div>

            <!-- End Date & Time -->
            <div class="space-y-2">
              <label class="text-xs font-semibold text-ink">Berakhir Tayang</label>
              <div class="grid grid-cols-2 gap-2">
                <input
                  v-model="form.endDate"
                  type="date"
                  class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
                />
                <input
                  v-model="form.endHour"
                  type="time"
                  class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- File Upload Box (Drag and Drop) -->
      <div class="flex flex-col gap-2">
        <label class="text-xs font-bold uppercase tracking-wider text-ink">
          Upload File Media <span class="text-critical-text">*</span>
        </label>

        <!-- Preview when file selected -->
        <div
          v-if="file && filePreview"
          class="relative flex items-center justify-between rounded-2xl border border-line bg-surface p-4 shadow-sm"
        >
          <div class="flex items-center gap-4">
            <div class="size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-canvas">
              <video v-if="isVideo" :src="filePreview" class="size-full object-cover" muted />
              <img v-else :src="filePreview" alt="Preview" class="size-full object-cover" />
            </div>

            <div class="space-y-1">
              <p class="text-sm font-bold text-ink">{{ file.name }}</p>
              <p class="text-xs text-ink">
                {{ (file.size / (1024 * 1024)).toFixed(2) }} MB • {{ isVideo ? 'Video MP4' : 'Gambar' }}
              </p>
              <span class="inline-flex rounded bg-online-bg px-2 py-0.5 text-[10px] font-bold text-online-text">
                Siap Diunggah
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Hapus file"
            class="max-md:size-11 shrink-0 rounded-lg border border-line p-2 text-ink hover:bg-critical-bg hover:text-critical-text transition"
            title="Hapus file"
            @click="removeFile"
          >
            <AppIcon name="close" class="size-5" />
          </button>
        </div>

        <!-- Dropzone area -->
        <div
          v-else
          class="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer"
          :class="
            isDragging
              ? 'border-selected-accent bg-selected-bg/40'
              : 'border-control-border bg-canvas hover:border-selected-accent hover:bg-surface-muted/30'
          "
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="onDrop"
          @click="($refs.fileInput as HTMLInputElement)?.click()"
        >
          <input
            ref="fileInput"
            type="file"
            :accept="FILE_TYPES.join(',')"
            class="hidden"
            @change="onFileInputChange"
          />

          <div class="flex size-14 items-center justify-center rounded-2xl bg-surface shadow-sm">
            <img :src="uploadIcon" alt="" class="size-7" />
          </div>

          <p class="mt-4 text-sm font-bold text-action-hover md:hidden">Ambil foto atau pilih file</p>
          <p class="mt-4 text-sm font-bold text-ink max-md:hidden">
            Tarik & Lepas file di sini, atau <span class="text-action-hover underline">Jelajahi</span>
          </p>
          <p class="mt-1 text-xs text-ink">
            Mendukung JPG, JPEG, PNG, GIF, MP4 (Maks. {{ MAX_MB }} MB)
          </p>
          <p class="mt-1 text-xs text-ink">
            Ukuran untuk {{ spotInfo.label }}: <span class="font-bold">{{ spotInfo.size }} px</span>
          </p>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="sheet-footer flex items-center justify-end gap-3 border-t border-line pt-4">
        <SheetError :message="errorMessage" />
        <AppButton variant="secondary" :disabled="busy" @click="$emit('close')">
          Batal
        </AppButton>
        <AppButton variant="primary" type="submit" :disabled="busy">
          {{ busy ? 'Mengunggah…' : 'Simpan Konten' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
