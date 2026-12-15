<script setup lang="ts">
// Whole-number field of a template slot: digits only, empty is null. Prices show thousands separators.
import { computed } from 'vue'

const props = defineProps<{
  label: string
  grouped?: boolean
  invalid?: boolean
}>()

const value = defineModel<number | null>({ required: true })

/** Highest price the API accepts has 13 digits; longer input can't be valid. */
const MAX_DIGITS = 12

const format = (n: number | null) => (n === null ? '' : props.grouped ? n.toLocaleString('id-ID') : String(n))
const text = computed(() => format(value.value))

function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, MAX_DIGITS)
  const next = digits ? Number(digits) : null
  value.value = next
  input.value = format(next) // also when the value didn't change, e.g. a letter was typed
}
</script>

<template>
  <label class="flex min-w-0 flex-col gap-1">
    <span class="text-xs text-ink xl:sr-only">{{ label }}</span>
    <input
      :value="text"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :aria-invalid="invalid || undefined"
      class="h-11 w-full min-w-0 rounded-lg border bg-surface px-3 text-sm text-ink-black tabular-nums outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20 xl:h-10"
      :class="invalid ? 'border-critical-accent' : 'border-control-border'"
      @input="onInput"
    />
  </label>
</template>
