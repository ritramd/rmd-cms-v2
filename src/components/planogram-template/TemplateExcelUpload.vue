<script setup lang="ts">
// "Upload Excel" of the template list and editor: reads the file, shows the rows that can't be used, and hands
// over the rest (v1 onUpload in draft-planogram/index.vue and [id].vue).
import { computed, ref, shallowRef } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import { ApiError } from '@/services/api'
import type { TemplateProduct, TemplateUpload } from '@/types/planogramTemplate'
import { parsePlanogramXlsx } from '@/utils/planogramExcel'

const props = defineProps<{
  /** The products SKUs are matched with. */
  loadProducts: () => Promise<TemplateProduct[]>
  /** The slots on screen get replaced, so that is asked first. */
  replaces?: boolean
}>()

const emit = defineEmits<{
  upload: [upload: TemplateUpload]
  error: [message: string]
}>()

const input = ref<HTMLInputElement | null>(null)
const reading = ref(false)
const result = shallowRef<TemplateUpload | null>(null)

const title = computed(() => {
  if (!result.value?.slots.length) return 'Tidak ada slot yang bisa dipakai'
  return props.replaces ? 'Ganti isi editor?' : `${result.value.errors.length} baris tidak bisa dipakai`
})

async function read(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = '' // the same file can be picked again after a correction
  if (!file) return
  reading.value = true
  try {
    const upload = await parsePlanogramXlsx(file, await props.loadProducts())
    if (upload.slots.length && !upload.errors.length && !props.replaces) emit('upload', upload)
    else result.value = upload
  } catch (err) {
    emit('error', err instanceof ApiError ? err.message : 'Gagal membaca file Excel.')
  } finally {
    reading.value = false
  }
}

function accept() {
  if (result.value) emit('upload', result.value)
  result.value = null
}
</script>

<template>
  <AppButton class="justify-center max-lg:min-h-11" :disabled="reading" @click="input?.click()">
    {{ reading ? 'Membaca file…' : 'Upload Excel' }}
  </AppButton>
  <input ref="input" type="file" accept=".xlsx,.xls" class="hidden" aria-label="File Excel planogram" @change="read" />

  <AppModal :open="result !== null" :title="title" width="w-[560px]" @close="result = null">
    <div v-if="result" class="flex flex-col gap-4 font-inter text-sm text-ink">
      <p v-if="result.slots.length && replaces">
        {{ result.slots.length }} slot terbaca dari file. Isi editor saat ini diganti, dan baru tersimpan setelah Anda
        klik Simpan.
      </p>
      <div v-if="result.errors.length">
        <p v-if="result.slots.length" class="font-semibold text-ink-strong">
          {{ replaces ? `${result.errors.length} baris dilewati:` : 'Baris ini dilewati:' }}
        </p>
        <ul class="mt-1 max-h-64 list-disc overflow-y-auto pl-5 leading-6">
          <li v-for="error in result.errors" :key="error">{{ error }}</li>
        </ul>
      </div>
      <div class="sheet-footer flex justify-end gap-3 pt-2">
        <AppButton @click="result = null">{{ result.slots.length ? 'Batal' : 'Tutup' }}</AppButton>
        <AppButton v-if="result.slots.length" variant="primary" data-autofocus @click="accept">
          {{ replaces ? 'Ganti' : 'Lanjut' }} dengan {{ result.slots.length }} slot
        </AppButton>
      </div>
    </div>
  </AppModal>
</template>
