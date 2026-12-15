<script setup lang="ts">
// Add / edit one member (v1 pages/membership "Tambah Member" and "Edit Member" dialogs). dev / ops_sv may
// set the owner client; everyone else's members belong to their own account.
import { computed, ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { MemberFormValues } from '@/types/membership'
import type { ClientOption } from '@/types/user'

const props = defineProps<{
  open: boolean
  /** null = add. */
  initial: MemberFormValues | null
  /** Owner picker, for dev / ops_sv; empty hides it. */
  clients: ClientOption[]
  submitting?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [values: MemberFormValues]
}>()

const blank = (): MemberFormValues => ({ nomor_nfc: '', nik: '', nama: '', limit: null, sisa: null, keterangan: '', ownerId: 0 })
const form = ref<MemberFormValues>(blank())
const tried = ref(false)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    form.value = props.initial ? { ...props.initial } : blank()
    tried.value = false
  },
  { immediate: true },
)

const isEdit = computed(() => props.initial !== null)
const nfcMissing = computed(() => !form.value.nomor_nfc.trim())

function numberOrNull(value: string): number | null {
  if (value.trim() === '') return null
  const n = Math.floor(Number(value))
  return Number.isNaN(n) || n < 0 ? null : n
}

function submit() {
  tried.value = true
  if (nfcMissing.value) return
  emit('submit', { ...form.value, nomor_nfc: form.value.nomor_nfc.trim() })
}

const input = (invalid = false) => [fieldClass, fieldStateClass(invalid), 'h-10 text-sm']
</script>

<template>
  <AppModal
    :open="open"
    :title="isEdit ? 'Edit Member' : 'Tambah Member'"
    :busy="submitting"
    width="w-[560px]"
    @close="emit('close')"
  >
    <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <label v-if="clients.length" class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Pemilik (Client)</span>
        <AppSelect v-model="form.ownerId" :class="input()">
          <option :value="0">{{ isEdit ? 'Pemilik saat ini' : 'Akun saya' }}</option>
          <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }} ({{ c.email }})</option>
        </AppSelect>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Nomor NFC *</span>
        <input v-model="form.nomor_nfc" type="text" data-autofocus :class="input(tried && nfcMissing)" />
        <span v-if="tried && nfcMissing" class="text-xs text-critical-text">Nomor NFC wajib diisi.</span>
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">NIK</span>
          <input v-model="form.nik" type="text" :class="input()" />
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Nama</span>
          <input v-model="form.nama" type="text" placeholder="Nama karyawan" :class="input()" />
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Limit</span>
          <input
            :value="form.limit ?? ''"
            type="number"
            min="0"
            :placeholder="isEdit ? '' : 'Default: 1'"
            :class="input()"
            @input="form.limit = numberOrNull(($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Sisa</span>
          <input
            :value="form.sisa ?? ''"
            type="number"
            min="0"
            :placeholder="isEdit ? '' : 'Default: sama dengan limit'"
            :class="input()"
            @input="form.sisa = numberOrNull(($event.target as HTMLInputElement).value)"
          />
        </label>
      </div>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Keterangan</span>
        <textarea
          v-model="form.keterangan"
          rows="2"
          class="w-full rounded-lg border border-control-border bg-surface-muted px-[13px] py-2 font-inter text-sm text-ink outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
      </label>

      <p v-if="error" role="alert" class="text-sm text-offline-text">{{ error }}</p>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : isEdit ? 'Simpan' : 'Tambah' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
