<script setup lang="ts">
// Not in Figma: a collapsible second level inside a sidebar group (Client Custom › Fujifilm Instax).
// Row styled like SidebarSubItem (Component 3, 11:1268); open/close behaviour as in SidebarNavGroup.
import { useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps<{
  label: string
  /** One of its links is the current page. */
  active?: boolean
}>()

const open = defineModel<boolean>('open', { default: false })
const panelId = useId()

function toggle() {
  open.value = !open.value
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <button
      type="button"
      :aria-expanded="open"
      :aria-controls="panelId"
      class="group flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition-colors hover:bg-surface-muted hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover cursor-pointer"
      :class="active ? 'font-bold text-action-hover' : 'font-medium text-ink'"
      @click="toggle"
    >
      <span class="size-1.5 shrink-0 rounded-full" :class="active ? 'bg-action' : 'bg-neutral-accent'" />
      <span class="min-w-0 flex-1 leading-snug break-words">{{ label }}</span>
      <AppIcon name="chevron-expand" class="size-4 shrink-0 transition-transform" :class="open && 'rotate-180'" />
    </button>
    <div v-show="open" :id="panelId" class="flex flex-col gap-1 pl-4">
      <slot />
    </div>
  </div>
</template>
