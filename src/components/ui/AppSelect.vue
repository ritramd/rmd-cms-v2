<script setup lang="ts" generic="T = string | number | null">
// Shared select field with a custom chevron so dropdown arrows sit proportionally across browsers.
import AppIcon from './AppIcon.vue'

defineOptions({ inheritAttrs: false })

const model = defineModel<T>()

withDefaults(
  defineProps<{
    chevronClass?: string
  }>(),
  {
    chevronClass: 'right-[13px]',
  },
)
</script>

<template>
  <span class="relative block w-full">
    <select
      v-bind="$attrs"
      v-model="model"
      class="peer appearance-none pr-10 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <slot />
    </select>
    <AppIcon
      name="line-select-chevron"
      class="pointer-events-none absolute top-1/2 -translate-y-1/2 peer-disabled:opacity-50"
      :class="chevronClass"
    />
  </span>
</template>
