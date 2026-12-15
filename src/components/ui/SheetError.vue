<script setup lang="ts">
// Phones: what went wrong with a form, as the first row of its `.sheet-footer`. Those buttons are pinned to the
// bottom of the sheet, so a message in the form itself can be scrolled out of sight or sit behind them.
// The form keeps its own message for wider screens (`max-md:hidden`), or sets `everywhere`.
defineProps<{
  message?: string | null
  everywhere?: boolean
}>()
</script>

<template>
  <p v-if="message" role="alert" class="text-sm font-medium break-words text-danger-strong md:mr-auto" :class="!everywhere && 'md:hidden'">{{ message }}</p>
</template>
