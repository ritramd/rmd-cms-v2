<script setup lang="ts">
// Modal for adding or editing a tutorial/troubleshoot document (Admin only).
// Mirrored from legacy rmd-cms/components/bantuan/tutorial.vue & troubleshoot.vue.
import { ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { GuideItem, GuideType } from '@/types/support'

const props = defineProps<{
  open: boolean
  guide?: GuideItem | null
  defaultType?: GuideType
  busy?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: { id?: number; title: string; type: GuideType; status: 'publish' | 'draft'; file: File | null }]
}>()

const title = ref('')
const type = ref<GuideType>('tutorial')
const status = ref<'publish' | 'draft'>('publish')
const file = ref<File | null>(null)
const fileError = ref<string | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      if (props.guide) {
        title.value = props.guide.title
        type.value = props.guide.type
        status.value = props.guide.status === 'draft' ? 'draft' : 'publish'
        file.value = null
      } else {
        title.value = ''
        type.value = props.defaultType ?? 'tutorial'
        status.value = 'publish'
        file.value = null
      }
      fileError.value = null
    }
  },
  { immediate: true },
)

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.[0] ?? null
  fileError.value = null

  if (!selected) {
    file.value = null
    return
  }

  // Max 5MB (same as legacy)
  if (selected.size > 5 * 1024 * 1024) {
    fileError.value = 'Ukuran file melebihi batas maksimal 5 MB.'
    input.value = ''
    file.value = null
    return
  }

  const ext = selected.name.split('.').pop()?.toLowerCase()
  if (ext !== 'pdf') {
    fileError.value = 'Tipe file harus PDF.'
    input.value = ''
    file.value = null
    return
  }

  file.value = selected
}

function onSubmit() {
  if (!title.value.trim()) return
  if (!props.guide && !file.value) {
    fileError.value = 'File dokumen PDF wajib diunggah.'
    return
  }

  emit('submit', {
    id: props.guide?.id,
    title: title.value.trim(),
    type: type.value,
    status: status.value,
    file: file.value,
  })
}
</script>

<template>
  <AppModal
    :open="open"
    :title="guide ? 'Ubah Dokumen Panduan' : 'Tambah Dokumen Panduan'"
    :busy="busy"
    width="w-[540px]"
    @close="$emit('close')"
  >
    <form class="flex flex-col gap-4 font-inter" @submit.prevent="onSubmit">
      <!-- Error notification -->
      <div v-if="error" role="alert" class="max-md:hidden rounded-lg bg-offline-bg p-3 text-xs font-medium text-offline-text">
        {{ error }}
      </div>

      <!-- Type selector -->
      <div class="flex flex-col gap-1.5">
        <label for="guide-type" class="text-xs font-semibold text-ink-black">Kategori Dokumen</label>
        <AppSelect
          id="guide-type"
          v-model="type"
          :disabled="busy || !!guide"
          chevron-class="right-3"
          class="h-10 max-md:h-11 w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none focus:border-action-hover"
        >
          <option value="tutorial">Tutorial</option>
          <option value="troubleshoot">Troubleshoot</option>
        </AppSelect>
      </div>

      <!-- Title input -->
      <div class="flex flex-col gap-1.5">
        <label for="guide-title" class="text-xs font-semibold text-ink-black">Judul Dokumen</label>
        <textarea
          id="guide-title"
          v-model="title"
          rows="3"
          required
          :disabled="busy"
          placeholder="Masukkan judul tutorial atau troubleshoot..."
          class="rounded-lg border border-control-border bg-surface p-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover"
        ></textarea>
      </div>

      <!-- Status toggle -->
      <div class="flex flex-col gap-1.5">
        <label for="guide-status" class="text-xs font-semibold text-ink-black">Status Publikasi</label>
        <AppSelect
          id="guide-status"
          v-model="status"
          :disabled="busy"
          chevron-class="right-3"
          class="h-10 max-md:h-11 w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none focus:border-action-hover"
        >
          <option value="publish">Publish (Terlihat oleh pengguna)</option>
          <option value="draft">Draft (Hanya admin)</option>
        </AppSelect>
      </div>

      <!-- File upload input -->
      <div class="flex flex-col gap-1.5">
        <label for="guide-file" class="text-xs font-semibold text-ink-black">
          File PDF {{ guide ? '(Kosongkan jika tidak diubah)' : '(Wajib)' }}
        </label>
        <input
          id="guide-file"
          type="file"
          accept="application/pdf"
          :disabled="busy"
          class="block w-full text-xs text-ink file:mr-4 file:rounded-lg file:border-0 file:bg-surface-muted file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-ink-black hover:file:bg-canvas"
          @change="onFileChange"
          @cancel.stop.prevent
        />
        <p class="text-[11px] text-ink">Maksimal 5MB, format dokumen PDF.</p>
        <p v-if="fileError" class="text-xs font-medium text-critical-text">{{ fileError }}</p>
      </div>

      <!-- Action buttons -->
      <div class="sheet-footer mt-4 flex items-center justify-end gap-3 border-t border-line pt-4">
        <SheetError :message="error" />
        <AppButton type="button" :disabled="busy" @click="$emit('close')">
          Batal
        </AppButton>
        <AppButton type="submit" variant="primary" :disabled="busy || !title.trim()">
          {{ busy ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
