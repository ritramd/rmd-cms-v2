<script setup lang="ts">
// Identity of a new machine on Tambah Vending (v1 pages/tambah-vending, first card): code, name, location,
// description, type and owner. v1's Accurate fields are left out (Accurate is deprecated).
import ConfigField from '@/components/configs/ConfigField.vue'
import { fieldClass, fieldStateClass } from '@/components/products/formStyles'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { NewVendingType, NewVendingValues, OwnerOption } from '@/types/kelolaVending'

withDefaults(
  defineProps<{
    owners?: OwnerOption[]
    /** Client Onboarding: the owner is the user being created. */
    hideOwner?: boolean
    errors: Partial<Record<keyof NewVendingValues, string>>
  }>(),
  { owners: () => [], hideOwner: false },
)

const form = defineModel<NewVendingValues>({ required: true })

const TYPES: NewVendingType[] = ['TCN22', 'TCN49', 'TCN10']
const field = (invalid: boolean) => [fieldClass, fieldStateClass(invalid), 'h-10 text-sm']
</script>

<template>
  <section class="flex flex-col gap-6 rounded-2xl bg-surface p-6 shadow-card">
    <header class="flex flex-col gap-1">
      <h2 class="text-lg font-bold text-ink-black">Data Mesin</h2>
      <p class="text-sm text-ink">Kode dan nama disimpan dalam huruf kapital.</p>
    </header>

    <div class="grid gap-x-6 gap-y-5 md:grid-cols-2">
      <ConfigField label="Kode Vending *" :error="errors.vendingCode">
        <input v-model="form.vendingCode" type="text" maxlength="15" :class="field(!!errors.vendingCode)" />
      </ConfigField>
      <ConfigField label="Nama Vending *" :error="errors.vendingName">
        <input v-model="form.vendingName" type="text" maxlength="50" :class="field(!!errors.vendingName)" />
      </ConfigField>
      <ConfigField label="Tipe Mesin *" :error="errors.tipeMesin">
        <AppSelect v-model="form.tipeMesin" :class="field(!!errors.tipeMesin)">
          <option value="" disabled>Pilih tipe mesin</option>
          <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
        </AppSelect>
      </ConfigField>
      <ConfigField v-if="!hideOwner" label="Pemilik (User) *" :error="errors.candidateUserId">
        <AppSelect v-model="form.candidateUserId" :class="field(!!errors.candidateUserId)">
          <option :value="null" disabled>Pilih user</option>
          <option v-for="o in owners" :key="o.id" :value="o.id">{{ o.name }}</option>
        </AppSelect>
      </ConfigField>
      <ConfigField label="Lokasi" class="md:col-span-2">
        <input v-model="form.vendingLocation" type="text" :class="field(false)" />
      </ConfigField>
      <ConfigField label="Deskripsi" class="md:col-span-2">
        <textarea
          v-model="form.vendingDescription"
          rows="3"
          class="w-full rounded-lg border border-control-border bg-surface-muted px-[13px] py-2 font-inter text-sm text-ink outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
      </ConfigField>
    </div>
  </section>
</template>
