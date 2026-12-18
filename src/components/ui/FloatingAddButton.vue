<script setup lang="ts">
// Figma mobile: round + with its label (e.g. 1097:58953 "Tambah"). Phones and tablets only (isMobile): wider screens have the page's own button.
import TintedIcon from './TintedIcon.vue'
import plusIcon from '@/assets/icons/line-plus.svg'

defineOptions({ inheritAttrs: false })

defineProps<{
  label: string
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <!-- Room to scroll the last card clear of the button. -->
  <div class="h-16 lg:hidden" aria-hidden="true" />
  <button
    type="button"
    v-bind="$attrs"
    class="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex min-h-14 items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover lg:hidden"
    @click="$emit('click')"
  >
    <span class="rounded-full bg-action px-3 py-1.5 text-xs font-bold text-white shadow-card">{{ label }}</span>
    <span class="flex size-14 items-center justify-center rounded-full bg-action shadow-primary">
      <TintedIcon :src="plusIcon" color="bg-white" class="size-6" />
    </span>
  </button>
</template>
