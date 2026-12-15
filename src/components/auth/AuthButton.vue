<script setup lang="ts">
// Figma: "Button" on the auth pages (1097:13218, 1097:14004)
defineProps<{
  loading?: boolean
}>()
</script>

<template>
  <button
    type="submit"
    :disabled="loading"
    class="w-full rounded-lg border border-line bg-action px-6 py-2.5 font-inter text-sm font-medium text-white shadow-hairline transition-colors enabled:hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-70 max-md:h-12 max-md:text-base"
  >
    <template v-if="loading">Memproses…</template>
    <slot v-else />
  </button>
</template>
