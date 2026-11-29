<script setup lang="ts">
// On/off, default limit and active window of the Custom Instax flow (v1 pages/custom-instax, top rows).
import { useId } from 'vue'
import ConfigToggleRow from '@/components/configs/ConfigToggleRow.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import type { InstaxConfig } from '@/types/instax'
import { fromDateTimeInput, toDateTimeInput } from '@/utils/instax'

const config = defineModel<InstaxConfig>({ required: true })
const id = useId()

function set<K extends keyof InstaxConfig>(key: K, value: InstaxConfig[K]) {
  config.value = { ...config.value, [key]: value }
}
const positive = (value: string) => Math.max(1, Math.floor(Number(value)) || 1)

const inputClass = [fieldClass, fieldStateClass(false), 'h-10 text-sm']
</script>

<template>
  <section class="flex flex-col gap-4">
    <ConfigToggleRow
      :model-value="config.is_active"
      label="Aktifkan Custom Fujifilm"
      hint="Saat aktif, pembeli produk di bawah harus menyetujui PDP dan verifikasi OTP sebelum bayar."
      @update:model-value="set('is_active', $event)"
    />
    <div class="grid gap-x-6 gap-y-4 md:grid-cols-2">
      <div class="flex flex-col gap-2">
        <label :for="`${id}-max`" :class="fieldLabelClass">Default Maksimum Pembelian / Periode *</label>
        <input
          :id="`${id}-max`"
          :value="config.max_quantity"
          type="number"
          min="1"
          required
          :class="inputClass"
          @change="set('max_quantity', positive(($event.target as HTMLInputElement).value))"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label :for="`${id}-period`" :class="fieldLabelClass">Default Periode (Hari, Rolling) *</label>
        <input
          :id="`${id}-period`"
          :value="config.period_days"
          type="number"
          min="1"
          required
          :class="inputClass"
          @change="set('period_days', positive(($event.target as HTMLInputElement).value))"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label :for="`${id}-start`" :class="fieldLabelClass">Tanggal Mulai (opsional)</label>
        <input
          :id="`${id}-start`"
          :value="toDateTimeInput(config.start_at)"
          type="datetime-local"
          :max="toDateTimeInput(config.end_at) || undefined"
          :class="inputClass"
          @change="set('start_at', fromDateTimeInput(($event.target as HTMLInputElement).value))"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label :for="`${id}-end`" :class="fieldLabelClass">Tanggal Berakhir (opsional)</label>
        <input
          :id="`${id}-end`"
          :value="toDateTimeInput(config.end_at)"
          type="datetime-local"
          :min="toDateTimeInput(config.start_at) || undefined"
          :class="inputClass"
          @change="set('end_at', fromDateTimeInput(($event.target as HTMLInputElement).value))"
        />
      </div>
    </div>
  </section>
</template>
