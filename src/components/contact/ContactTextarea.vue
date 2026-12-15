<script setup lang="ts">
// Labelled textarea with a character counter (v1 components/kontak/*: 200 characters, "*required").
// Not in Figma; field styling follows the product form (formStyles.ts).
import { useId } from 'vue'
import { fieldLabelClass } from '@/components/products/formStyles'

withDefaults(
  defineProps<{
    label: string
    placeholder?: string
    maxlength?: number
    rows?: number
  }>(),
  { placeholder: '', maxlength: 200, rows: 3 },
)

const value = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="flex flex-col gap-2">
    <label :for="id" :class="fieldLabelClass">{{ label }} <span class="text-critical-text">*</span></label>
    <textarea
      :id="id"
      v-model="value"
      :rows="rows"
      :maxlength="maxlength"
      :placeholder="placeholder"
      required
      class="w-full resize-y rounded-lg border border-control-border bg-surface-muted px-[13px] py-2.5 font-inter text-sm text-ink outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
    />
    <span class="self-end text-xs text-ink">{{ value.length }}/{{ maxlength }}</span>
  </div>
</template>
