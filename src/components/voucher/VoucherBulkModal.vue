<script setup lang="ts">
// Bulk voucher upload (v1 pages/sales-voucher "bulk" tab): Excel template, owner, then a per-row result list.
import { ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { MineClient, VoucherBulkResult } from '@/types/salesVoucher'

const props = defineProps<{
  open: boolean
  clients: MineClient[]
  defaultOwner: number
  submitting?: boolean
  error?: string | null
  /** Shown once an upload finished. */
  result: VoucherBulkResult | null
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
/** Bumped to re-render the file input, which can't be cleared through v-model. */
const inputKey = ref(0)

function clearFile() {
  file.value = null
  inputKey.value++
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    clearFile()
    ownerId.value = props.clients.length ? 0 : props.defaultOwner
    fileError.value = null
  },
)
// The clients can arrive while the form is open: the owner has to be picked then, not silently the account itself.
watch(
  () => props.clients,
  (clients) => {
    if (props.open && clients.length && !clients.some((c) => c.id === ownerId.value)) ownerId.value = 0
  },
)
// Once a file is processed, drop it so "Unggah" can't send the same rows twice.
watch(
  () => props.result,
  (result) => {
    if (result) clearFile()
  },
)

function pick(event: Event) {
  const input = event.target as HTMLInputElement
  const picked = input.files?.[0] ?? null
  fileError.value = null
  file.value = null
  if (!picked) return
  if (!/\.xlsx?$/i.test(picked.name)) fileError.value = 'File harus berformat .xlsx atau .xls.'
  else if (picked.size > MAX_BYTES) fileError.value = 'Ukuran file maksimal 5 MB.'
  else file.value = picked
  if (fileError.value) input.value = ''
}

function submit() {
  if (file.value && ownerId.value) emit('submit', file.value, ownerId.value)
}
</script>

<template>
  <AppModal :open="open" title="Upload Voucher Massal" :busy="submitting" width="w-[640px]" @close="emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <p class="text-sm text-ink">
        Isi template Excel, satu voucher per baris.
        <button type="button" class="font-medium text-action-hover hover:underline" @click="emit('template')">Unduh template</button>
      </p>
      <label v-if="clients.length" class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Owner / Client *</span>
        <AppSelect v-model="ownerId" :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
          <option :value="0" disabled>Pilih client</option>
          <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }}</option>
        </AppSelect>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">File Excel</span>
        <input
          :key="inputKey"
          type="file"
          accept=".xls,.xlsx"
          class="text-sm text-ink file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-selected-bg file:px-4 file:py-2 file:text-sm file:font-medium file:text-action-hover"
          @change="pick"
        />
        <span v-if="fileError" class="text-xs text-critical-text">{{ fileError }}</span>
      </label>

      <p v-if="error" role="alert" class="text-sm text-offline-text">{{ error }}</p>

      <div v-if="result" class="flex flex-col gap-2 rounded-xl bg-surface-muted p-4">
        <p class="text-sm font-semibold text-ink-black">
          Berhasil {{ result.summary.created }} dari {{ result.summary.total }} baris; gagal {{ result.summary.failed }}.
        </p>
        <ul v-if="result.rows.some((r) => r.status !== 'created')" class="max-h-48 overflow-y-auto text-xs">
          <li
            v-for="r in result.rows.filter((row) => row.status !== 'created')"
            :key="r.row"
            class="border-t border-line py-1.5 first:border-t-0"
          >
            <span class="font-semibold text-ink-black">Baris {{ r.row }}</span>
            <span v-if="r.code" class="font-mono"> · {{ r.code }}</span>
            <span class="text-offline-text"> · {{ r.message ?? r.status }}</span>
          </li>
        </ul>
      </div>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Tutup</AppButton>
        <AppButton type="submit" variant="primary" :disabled="!file || !ownerId || submitting">
          {{ submitting ? 'Mengunggah…' : 'Unggah' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
