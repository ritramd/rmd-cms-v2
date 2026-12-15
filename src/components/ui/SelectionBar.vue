<script setup lang="ts">
// Phones: fixed bar while rows are being picked ("2 mesin dipilih" and the action). Its own height is
// reserved in the page, so the last row stays reachable.
withDefaults(
  defineProps<{
    count: number
    /** What is being picked. */
    noun?: string
    actionLabel: string
    busy?: boolean
    /** The list is being reloaded: the picks may be out of date. */
    disabled?: boolean
    /** Destructive action: red button. */
    danger?: boolean
  }>(),
  { noun: 'mesin' },
)

defineEmits<{
  action: []
}>()
</script>

<template>
  <div class="h-20" aria-hidden="true" />
  <div
    class="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
  >
    <p class="text-sm font-medium text-ink" aria-live="polite">{{ count }} {{ noun }} dipilih</p>
    <button
      type="button"
      :disabled="!count || busy || disabled"
      class="min-h-11 rounded-xl px-5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:opacity-50"
      :class="danger ? 'bg-critical-accent' : 'bg-action shadow-primary'"
      @click="$emit('action')"
    >
      {{ busy ? 'Memproses…' : `${actionLabel} (${count})` }}
    </button>
  </div>
</template>
