<script setup lang="ts">
// One group of on-machine texts on the Custom Instax form (v1 pages/custom-instax: "Consent PDP",
// "Copy Flow OTP", "Copy Limit & QR"). Over-limit text is flagged, as in v1, but doesn't block saving.
import { useId } from 'vue'
import { fieldLabelClass } from '@/components/products/formStyles'
import type { InstaxCopy, InstaxCopyFieldSpec, InstaxCopyKey } from '@/types/instax'

defineProps<{
  title: string
  fields: InstaxCopyFieldSpec[]
}>()

const copy = defineModel<InstaxCopy>({ required: true })
const baseId = useId()

const length = (text: string | undefined) => Array.from(text ?? '').length

function update(key: InstaxCopyKey, value: string) {
  copy.value = { ...copy.value, [key]: value }
}

const inputClass =
  'w-full rounded-lg border bg-surface-muted px-[13px] py-2 font-inter text-sm text-ink outline-none focus:ring-2'
const okClass = 'border-control-border focus:border-action-hover focus:ring-action-hover/20'
const overClass = 'border-critical-accent focus:ring-critical-accent/20'
</script>

<template>
  <section class="flex flex-col gap-4">
    <h2 class="text-base font-bold text-ink-black">{{ title }}</h2>
    <div class="grid gap-x-6 gap-y-4 md:grid-cols-2">
      <div v-for="field in fields" :key="field.key" class="flex flex-col gap-2" :class="field.wide && 'md:col-span-2'">
        <label :for="`${baseId}-${field.key}`" :class="fieldLabelClass">
          {{ field.label }} <span v-if="field.required" class="text-critical-text">*</span>
        </label>
        <textarea
          v-if="field.rows"
          :id="`${baseId}-${field.key}`"
          :value="copy[field.key]"
          :rows="field.rows"
          :required="field.required"
          :class="[inputClass, 'resize-y', length(copy[field.key]) > field.limit ? overClass : okClass]"
          @input="update(field.key, ($event.target as HTMLTextAreaElement).value)"
        />
        <input
          v-else
          :id="`${baseId}-${field.key}`"
          :value="copy[field.key]"
          type="text"
          :required="field.required"
          :class="[inputClass, length(copy[field.key]) > field.limit ? overClass : okClass]"
          @input="update(field.key, ($event.target as HTMLInputElement).value)"
        />
        <span
          class="self-end text-xs"
          :class="length(copy[field.key]) > field.limit ? 'font-semibold text-critical-text' : 'text-ink'"
        >
          {{ length(copy[field.key]) }}/{{ field.limit }}
          <template v-if="length(copy[field.key]) > field.limit"> · terlalu panjang untuk layar mesin</template>
        </span>
      </div>
    </div>
  </section>
</template>
