<script setup lang="ts">
// Admin › On Boarding Client (v1 pages/client-onboarding): a new main client with its first machine and that
// machine's config, in one go. The machine and config cards are Tambah Vending's. Not in Figma.
import { ref } from 'vue'
import MachineConfigForm from '@/components/configs/MachineConfigForm.vue'
import VmConfigForm from '@/components/configs/VmConfigForm.vue'
import NewVendingForm from '@/components/kelola-vending/NewVendingForm.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { onboardClient } from '@/services/admin'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import type { NewVendingValues } from '@/types/kelolaVending'
import type { ConfigErrors, MachineConfigForm as MachineForm, VmConfigForm as VmForm } from '@/types/vmConfig'
import { emptyNewVending, validateNewVending, type NewVendingErrors } from '@/utils/newVending'
import { isValidEmail, revealFirstInvalidField } from '@/utils/validation'
import { defaultVmConfigForm, validateMachineConfig, validateVmConfig } from '@/utils/vmConfig'

type Package = 'Starter' | 'Pro' | 'Priority'
const PACKAGES: Package[] = ['Starter', 'Pro', 'Priority']

const isDev = (getSession()?.subRole ?? '').includes('dev')

const name = ref('')
const email = ref('')
const pkg = ref<Package | ''>('')
const machine = ref<NewVendingValues>(emptyNewVending())
const vmForm = ref<VmForm>(defaultVmConfigForm())
const machineForm = ref<MachineForm>({ categories: '', isDropSensor: false })

const userErrors = ref<{ name?: string; email?: string; pkg?: string }>({})
const machineErrors = ref<NewVendingErrors>({})
const vmErrors = ref<ConfigErrors<VmForm>>({})
const hardwareErrors = ref<ConfigErrors<MachineForm>>({})

const confirmOpen = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

function validate(): boolean {
  userErrors.value = {
    ...(!name.value.trim() && { name: 'Nama user wajib diisi.' }),
    ...(!isValidEmail(email.value.trim()) && { email: 'Masukkan email yang valid.' }),
    ...(!pkg.value && { pkg: 'Pilih paket.' }),
  }
  machineErrors.value = validateNewVending(machine.value, false)
  vmErrors.value = validateVmConfig(vmForm.value)
  hardwareErrors.value = validateMachineConfig(machineForm.value)
  return [userErrors, machineErrors, vmErrors, hardwareErrors].every((e) => !Object.keys(e.value).length)
}

function ask() {
  if (!validate()) {
    failure.value = 'Lengkapi semua kolom yang wajib diisi.'
    void revealFirstInvalidField()
    return
  }
  error.value = null
  confirmOpen.value = true
}

async function confirm() {
  const m = machine.value
  if (!pkg.value || !m.tipeMesin) return
  busy.value = true
  error.value = null
  try {
    await onboardClient({
      user: { name: name.value, email: email.value, package: pkg.value },
      machine: {
        code: m.vendingCode,
        name: m.vendingName,
        location: m.vendingLocation,
        description: m.vendingDescription,
        type: m.tipeMesin,
      },
      vmConfig: vmForm.value,
      hardware: machineForm.value,
    })
    confirmOpen.value = false
    success.value = `${name.value.trim()} dan mesin ${m.vendingCode.trim().toUpperCase()} berhasil dibuat.`
    name.value = ''
    email.value = ''
    pkg.value = ''
    machine.value = emptyNewVending()
    vmForm.value = defaultVmConfigForm()
    machineForm.value = { categories: '', isDropSensor: false }
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Onboarding gagal. Silakan coba lagi.'
  } finally {
    busy.value = false
  }
}

const input = (invalid?: string) => [fieldClass, fieldStateClass(!!invalid), 'h-10 text-sm']
</script>

<template>
  <DashboardLayout title="On Boarding Client" subtitle="Buat client baru beserta mesin pertama dan konfigurasinya.">
    <form class="flex flex-col gap-6" novalidate @submit.prevent="ask">
      <section data-tour="page-content" class="flex flex-col gap-6 rounded-2xl bg-surface p-6 shadow-card">
        <header class="flex flex-col gap-1">
          <h2 class="text-lg font-bold text-ink-strong">Data User</h2>
          <p class="text-sm text-ink-muted">Dibuat sebagai main client.</p>
        </header>
        <div class="grid gap-x-6 gap-y-5 md:grid-cols-3">
          <label class="flex flex-col gap-1">
            <span :class="fieldLabelClass">Nama *</span>
            <input v-model="name" type="text" :class="input(userErrors.name)" />
            <span v-if="userErrors.name" class="text-xs text-danger-strong">{{ userErrors.name }}</span>
          </label>
          <label class="flex flex-col gap-1">
            <span :class="fieldLabelClass">Email *</span>
            <input v-model="email" type="email" :class="input(userErrors.email)" />
            <span v-if="userErrors.email" class="text-xs text-danger-strong">{{ userErrors.email }}</span>
          </label>
          <label class="flex flex-col gap-1">
            <span :class="fieldLabelClass">Paket *</span>
            <AppSelect v-model="pkg" :class="input(userErrors.pkg)">
              <option value="" disabled>Pilih paket</option>
              <option v-for="p in PACKAGES" :key="p" :value="p">{{ p }}</option>
            </AppSelect>
            <span v-if="userErrors.pkg" class="text-xs text-danger-strong">{{ userErrors.pkg }}</span>
          </label>
        </div>
      </section>

      <NewVendingForm v-model="machine" :errors="machineErrors" hide-owner />

      <div class="grid gap-6 xl:grid-cols-2">
        <VmConfigForm
          v-model="vmForm"
          :code="machine.vendingCode.toUpperCase() || 'baru'"
          :exists="false"
          is-new
          :errors="vmErrors"
          :is-dev="isDev"
          :can-use-cart="pkg === 'Pro' || pkg === 'Priority' || isDev"
        />
        <MachineConfigForm
          v-model="machineForm"
          :code="machine.vendingCode.toUpperCase() || 'baru'"
          :errors="hardwareErrors"
          is-dev
        />
      </div>

      <div class="flex justify-end">
        <AppButton data-tour="page-action" variant="primary" type="submit">Proses Onboarding</AppButton>
      </div>
    </form>

    <ConfirmDialog
      :open="confirmOpen"
      title="Proses onboarding?"
      message="User, mesin, dan konfigurasinya akan dibuat sekaligus. Pastikan datanya sudah benar."
      confirm-label="Ya, Proses"
      :busy="busy"
      :error="error"
      @confirm="confirm"
      @close="confirmOpen = false"
    />
    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
