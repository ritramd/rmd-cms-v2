<script setup lang="ts">
// Figma: announcement row, collapsed (1097:21887) and expanded (1097:21936)
import { computed, useId } from 'vue'
import { icons } from '@/assets/icons'
import chevronIcon from '@/assets/announcement/chevron.svg'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import type { Announcement } from '@/types/announcement'
import { formatWibDateTime } from '@/utils/format'
import { htmlToText, sanitizeHtml } from '@/utils/html'

const props = defineProps<{
  announcement: Announcement
  open: boolean
  icon: 'restock' | 'power-off'
  /** Announcement Board page: also shows the category and date under the title (v1 announcement detail). */
  detailed?: boolean
}>()

defineEmits<{
  toggle: []
}>()

const bodyId = useId()

const unread = computed(() => props.announcement.read_state !== 1)
const preview = computed(() => props.announcement.description || htmlToText(props.announcement.content))
// Only parse/sanitize the full HTML once the row is opened.
const body = computed(() => (props.open ? sanitizeHtml(props.announcement.content) : ''))
</script>

<template>
  <li>
    <button
      type="button"
      class="flex w-full gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action-hover"
      :class="open ? 'items-start' : 'items-center'"
      :aria-expanded="open"
      :aria-controls="bodyId"
      @click="$emit('toggle')"
    >
      <span class="flex shrink-0 rounded-lg bg-info-bg px-2 py-[13px]">
        <TintedIcon :src="icons[icon]" color="bg-info-text" class="size-3.5 -scale-y-100" />
      </span>
      <span class="flex min-w-0 flex-1 flex-col" :class="open && 'gap-2'">
        <span class="flex items-center gap-1.5 text-sm font-bold text-ink-black">
          <span v-if="unread" class="size-1.5 shrink-0 rounded-full bg-action" title="Belum dibaca" />
          <span :class="!open && 'truncate'">{{ announcement.title }}</span>
        </span>
        <span v-if="detailed" class="text-xs text-ink">
          {{ [announcement.category, formatWibDateTime(announcement.created_at)].filter(Boolean).join(' · ') }}
        </span>
        <span v-if="!open" class="truncate text-xs text-ink">{{ preview }}</span>
      </span>
      <img
        :src="chevronIcon"
        alt=""
        class="shrink-0 transition-transform"
        :class="open ? '-rotate-90' : 'rotate-90'"
      />
    </button>
    <!-- Sits under the title column: tile (30px) + gap (12px). -->
    <div
      v-if="open"
      :id="bodyId"
      class="mt-2 mr-11 ml-[42px] text-sm text-black/85 [&_a]:text-action-hover [&_a]:underline [&_img]:mt-2 [&_img]:h-auto [&_img]:w-full [&_img]:rounded-lg [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-2 [&_ul]:list-disc"
      v-html="body"
    />
    <div v-if="open && $slots.actions" class="mt-4 mr-11 ml-[42px] flex flex-wrap gap-3"><slot name="actions" /></div>
  </li>
</template>
