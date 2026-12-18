<script setup lang="ts">
// Accordion list for FAQ items (v1 pages/faq/index.vue) with Super Admin status pill and edit/delete actions.
import AppIcon from '@/components/ui/AppIcon.vue'
import type { FaqItem } from '@/types/support'
import { sanitizeHtml } from '@/utils/html'

defineProps<{
  items: FaqItem[]
  openIds: Set<number>
  isAdmin?: boolean
}>()

const emit = defineEmits<{
  toggle: [id: number]
  edit: [item: FaqItem]
  delete: [item: FaqItem]
}>()

const actionClass =
  'flex size-8 max-md:size-11 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover'
</script>

<template>
  <div class="flex flex-col gap-3">
    <div
      v-for="item in items"
      :key="item.id"
      class="rounded-2xl border border-line bg-surface shadow-card transition"
    >
      <!-- Phones: the question gets the full width, the admin actions go under it. -->
      <div class="flex items-center justify-between gap-4 p-5 max-md:flex-wrap max-md:gap-2 max-md:p-4">
        <button
          type="button"
          class="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer max-md:basis-full focus-visible:outline-2 focus-visible:outline-action-hover rounded-lg"
          :aria-expanded="openIds.has(item.id)"
          @click="emit('toggle', item.id)"
        >
          <span class="min-w-0 flex-1 text-base font-bold text-ink-black">{{ item.question }}</span>
          <span
            v-if="isAdmin"
            class="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold"
            :class="
              item.status === 'publish'
                ? 'bg-online-bg text-online-text'
                : 'bg-surface-muted text-ink'
            "
          >
            {{ item.status === 'publish' ? 'Publish' : 'Draft' }}
          </span>
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted transition-transform duration-200"
            :class="openIds.has(item.id) ? 'rotate-180' : ''"
          >
            <AppIcon name="chevron-expand" class="size-4" />
          </span>
        </button>

        <div v-if="isAdmin" class="flex shrink-0 items-center gap-1 border-l border-line pl-3 max-md:ml-auto max-md:border-l-0 max-md:pl-0">
          <button
            type="button"
            :class="actionClass"
            class="text-ink hover:bg-surface-muted hover:text-action-hover"
            :aria-label="`Edit ${item.question}`"
            title="Ubah FAQ"
            @click.stop="emit('edit', item)"
          >
            <AppIcon name="line-pencil" class="size-4" />
          </button>
          <button
            type="button"
            :class="actionClass"
            class="text-critical-text hover:bg-critical-bg"
            :aria-label="`Hapus ${item.question}`"
            title="Hapus FAQ"
            @click.stop="emit('delete', item)"
          >
            <AppIcon name="line-trash" class="size-4" />
          </button>
        </div>
      </div>

      <div
        v-if="openIds.has(item.id)"
        class="border-t border-line px-5 pt-3 pb-5 text-sm leading-relaxed text-ink [&_a]:text-action-hover [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5"
        v-html="sanitizeHtml(item.answer)"
      />
    </div>
  </div>
</template>
