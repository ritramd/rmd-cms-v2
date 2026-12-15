<script setup lang="ts">
// On/off switch for settings (replaces v1's el-switch). Not in Figma; lime with an ink thumb when on (colour guide).
defineProps<{
  /** Accessible name; the visible label usually sits next to the switch. */
  label: string
  disabled?: boolean
}>()

const checked = defineModel<boolean>({ required: true })
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="checked"
    :aria-label="label"
    :disabled="disabled"
    class="touch-target relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:cursor-not-allowed disabled:opacity-50"
    :class="checked ? 'border-ink-black bg-online-accent' : 'border-control-border bg-control-border'"
    @click="checked = !checked"
  >
    <span
      class="inline-block size-4.5 rounded-full transition"
      :class="checked ? 'translate-x-[22px] bg-ink-black' : 'translate-x-0.5 bg-white'"
    />
  </button>
</template>
