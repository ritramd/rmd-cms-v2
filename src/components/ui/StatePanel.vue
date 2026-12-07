<script setup lang="ts">
// Empty or failed-load panel for card and grid pages (tables show these as a row instead).
// A failed load offers "Coba lagi", like the tables' error rows.
import AppButton from './AppButton.vue'

withDefaults(
  defineProps<{
    variant?: 'empty' | 'error'
    title: string
    description?: string
  }>(),
  { variant: 'empty' },
)

defineEmits<{ retry: [] }>()
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-4 py-16 text-center shadow-card"
    :role="variant === 'error' ? 'alert' : undefined"
  >
    <slot name="illustration" />
    <p class="text-base font-semibold" :class="variant === 'error' ? 'text-danger-strong' : 'text-ink-heading'">
      {{ title }}
    </p>
    <p v-if="description" class="mt-1 max-w-md text-sm text-ink-muted">{{ description }}</p>
    <AppButton v-if="variant === 'error'" class="mt-4" @click="$emit('retry')">Coba lagi</AppButton>
    <slot />
  </div>
</template>
