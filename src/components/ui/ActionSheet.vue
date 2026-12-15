<script setup lang="ts">
// Figma mobile: actions behind a card's ⋮ (1097:62427) — title, the item's name, icon + label rows.
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { SheetAction } from '@/types/ui'

defineProps<{
  open: boolean
  title: string
  subtitle?: string
  actions: SheetAction[]
}>()

const emit = defineEmits<{
  close: []
  select: [key: string]
}>()

function choose(action: SheetAction) {
  // `select` first: the page usually forgets which item the sheet was about when it closes.
  if (!action.to) emit('select', action.key)
  emit('close')
}
</script>

<template>
  <AppModal :open="open" :title="title" width="w-[420px]" @close="$emit('close')">
    <p v-if="subtitle" class="pb-2 text-sm text-ink-muted">{{ subtitle }}</p>
    <ul class="divide-y divide-line-soft">
      <li v-for="action in actions" :key="action.key">
        <component
          :is="action.to ? RouterLink : 'button'"
          :to="action.to"
          :type="action.to ? undefined : 'button'"
          class="flex min-h-12 w-full items-center gap-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
          :class="action.danger ? 'text-danger-strong' : 'text-ink-strong hover:text-primary'"
          @click="choose(action)"
        >
          <AppIcon :name="action.icon" class="size-5 shrink-0" />
          {{ action.label }}
        </component>
      </li>
    </ul>
  </AppModal>
</template>
