<script setup lang="ts">
// Kelola Vending › Tambah Vending (v1 pages/tambah-vending/index.vue): registers a machine for an owner, then
// writes its hardware row and kiosk config, as v1 does. The config cards are the VM Config page's.
// The backend lets only the super admin (user 1) add machines or list owners.
import { ref } from 'vue'
import MachineConfigForm from '@/components/configs/MachineConfigForm.vue'
import VmConfigForm from '@/components/configs/VmConfigForm.vue'
import NewVendingForm from '@/components/kelola-vending/NewVendingForm.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { addVendingMachine, fetchOwnerOptions } from '@/services/kelolaVending'
import { initNewMachine, saveVmConfig } from '@/services/vmConfig'
import type { NewVendingValues } from '@/types/kelolaVending'
import type { ConfigErrors, MachineConfigForm as MachineForm, VmConfigForm as VmForm } from '@/types/vmConfig'
import { defaultVmConfigForm, validateMachineConfig, validateVmConfig } from '@/utils/vmConfig'

const session = getSession()
const isDev = (session?.subRole ?? '').includes('dev')
const canUseCart = ['Pro', 'Priority'].includes(session?.package ?? '') || isDev

const emptyIdentity = (): NewVendingValues => ({
  vendingCode: '',
  vendingName: '',
  vendingLocation: '',
  vendingDescription: '',
  tipeMesin: '',
  candidateUserId: null,
})

const identity = ref<NewVendingValues>(emptyIdentity())
const vmForm = ref<VmForm>(defaultVmConfigForm())
const machineForm = ref<MachineForm>({ categories: '', isDropSensor: false })
const identityErrors = ref<Partial<Record<keyof NewVendingValues, string>>>({})
const vmErrors = ref<ConfigErrors<VmForm>>({})
const machineErrors = ref<ConfigErrors<MachineForm>>({})

const owners = useAsyncData(fetchOwnerOptions, 'Gagal memuat daftar user.')
const saving = ref(false)
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

function validateIdentity(v: NewVendingValues) {
  const errors: Partial<Record<keyof NewVendingValues, string>> = {}
  const code = v.vendingCode.trim()
  const name = v.vendingName.trim()
  if (code.length < 3 || code.length > 15) errors.vendingCode = 'Kode vending 3–15 karakter.'
  if (name.length < 3 || name.length > 50) errors.vendingName = 'Nama vending 3–50 karakter.'
  if (!v.tipeMesin) errors.tipeMesin = 'Pilih tipe mesin.'
  if (!v.candidateUserId) errors.candidateUserId = 'Pilih user pemilik mesin.'
  return errors
}

async function submit() {
  identityErrors.value = validateIdentity(identity.value)
  vmErrors.value = validateVmConfig(vmForm.value)
  machineErrors.value = validateMachineConfig(machineForm.value)
  const v = identity.value
  if (
    Object.keys(identityErrors.value).length ||
    Object.keys(vmErrors.value).length ||
    Object.keys(machineErrors.value).length ||
    !v.tipeMesin ||
    !v.candidateUserId
  ) {
    failure.value = 'Lengkapi semua kolom yang wajib diisi.'
    return
  }

  saving.value = true
  const code = v.vendingCode.trim().toUpperCase()
  try {
    const result = await addVendingMachine({
      vendingCode: code,
      vendingName: v.vendingName.trim(),
      candidateUserId: v.candidateUserId,
      vendingLocation: v.vendingLocation.trim(),
      vendingDescription: v.vendingDescription.trim(),
      tipeMesin: v.tipeMesin,
    })
    await initNewMachine({
      code,
      name: v.vendingName.trim().toUpperCase(),
      description: v.vendingDescription.trim(),
      address: v.vendingLocation.trim(),
      type: v.tipeMesin,
      ownerId: v.candidateUserId,
      hardware: machineForm.value,
    })
    await saveVmConfig(code, vmForm.value)
    success.value =
      result === 'exists'
        ? `Mesin ${code} sudah terdaftar; konfigurasinya diperbarui.`
        : `Mesin ${code} berhasil ditambahkan dengan konfigurasinya.`
    identity.value = emptyIdentity()
    vmForm.value = defaultVmConfigForm()
    machineForm.value = { categories: '', isDropSensor: false }
  } catch (err) {
    failure.value = err instanceof ApiError ? err.message : 'Gagal menambahkan vending machine.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <DashboardLayout title="Tambah Vending" subtitle="Daftarkan mesin baru beserta konfigurasinya.">
    <p
      v-if="owners.error.value"
      class="mb-6 rounded-2xl bg-danger-soft px-6 py-4 text-sm font-medium text-danger-strong"
    >
      {{ owners.error.value }}
    </p>

    <form class="flex flex-col gap-6" @submit.prevent="submit">
      <NewVendingForm v-model="identity" :owners="owners.data.value ?? []" :errors="identityErrors" />
      <div class="grid gap-6 xl:grid-cols-2">
        <VmConfigForm
          v-model="vmForm"
          :code="identity.vendingCode.toUpperCase() || 'baru'"
          :exists="false"
          :errors="vmErrors"
          :is-dev="isDev"
          :can-use-cart="canUseCart"
        />
        <!-- v1's Tambah Vending lets everyone set the hardware fields, unlike VM Config. -->
        <MachineConfigForm
          v-model="machineForm"
          :code="identity.vendingCode.toUpperCase() || 'baru'"
          :errors="machineErrors"
          is-dev
        />
      </div>
      <div class="flex justify-end">
        <AppButton variant="primary" type="submit" :disabled="saving">
          {{ saving ? 'Menyimpan…' : 'Tambah Vending' }}
        </AppButton>
      </div>
    </form>

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
