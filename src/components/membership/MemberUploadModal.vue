<script setup lang="ts">
// Mass insert members from Excel (v1 pages/membership "Mass Insert Member"): .xls/.xlsx up to 5 MB with a
// "Nomor Kartu" column (the template). v1 also read the header in the browser; the backend checks it here.
import { ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { ClientOption } from '@/types/user'

const props = defineProps<{
  open: boolean
  clients: ClientOption[]
  submitting?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [file: File, ownerId: number]
  template: []
}>()

const MAX_BYTES = 5 * 1024 * 1024
const file = ref<File | null>(null)
const ownerId = ref(0)
const fileError = ref<string | null>(null)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    file.value = null
    ownerId.value = 0
    fileError.value = null
  },
)

function pick(event: Event) {
  const input = event.target as HTMLInputElement
  const picked = input.files?.[0] ?? null
  fileError.value = null
  file.value = null
  if (!picked) return
  if (!/\.xlsx?$/i.test(picked.name)) fileError.value = 'File harus berformat .xls atau .xlsx.'
  else if (picked.size > MAX_BYTES) fileError.value = 'Ukuran file maksimal 5 MB.'
  else file.value = picked
  if (fileError.value) input.value = ''
}

function submit() {
  if (file.value) emit('submit', file.value, ownerId.value)
}
</script>

<template>
  <AppModal :open="open" title="Mass Insert Member" :busy="submitting" width="w-[520px]" @close="emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <p class="text-sm text-ink">
        Unggah file Excel dengan kolom <strong class="text-ink-black">Nomor Kartu</strong>.
        <button type="button" class="font-medium text-action-hover hover:underline" @click="emit('template')">
          Unduh template
        </button>
      </p>
      <label v-if="clients.length" class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Pemilik (Client)</span>
        <AppSelect v-model="ownerId" :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
          <option :value="0">Akun saya</option>
          <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }} ({{ c.email }})</option>
        </AppSelect>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">File Excel</span>
        <input
          type="file"
          accept=".xls,.xlsx"
          class="text-sm text-ink file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-selected-bg file:px-4 file:py-2 file:text-sm file:font-medium file:text-action-hover"
          @change="pick"
        />
        <span v-if="fileError" class="text-xs text-critical-text">{{ fileError }}</span>
      </label>

      <p v-if="error" role="alert" class="text-sm text-offline-text">{{ error }}</p>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="!file || submitting">
          {{ submitting ? 'Mengunggah…' : 'Unggah' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
