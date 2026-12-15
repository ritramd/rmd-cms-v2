<script setup lang="ts">
// Figma mobile: Tutorial & Troubleshoot (1097:57399), two cards a row. Admins get ⋮ and the status as well.
import { ref } from 'vue'
import downloadIcon from '@/assets/icons/download.svg'
import receiptIcon from '@/assets/icons/receipt-long.svg'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import IconButton from '@/components/ui/IconButton.vue'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import { getGuideDownloadUrl } from '@/services/support'
import type { GuideItem } from '@/types/support'
import type { SheetAction } from '@/types/ui'

defineProps<{
  items: GuideItem[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  isAdmin?: boolean
  /** A search or category is on, so "no cards" means no match. */
  filtered?: boolean
}>()

const emit = defineEmits<{
  retry: []
  edit: [item: GuideItem]
  delete: [item: GuideItem]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const ACTIONS: SheetAction[] = [
  { key: 'edit', label: 'Ubah', icon: 'line-pencil' },
  { key: 'delete', label: 'Hapus', icon: 'line-trash', danger: true },
]
const actionGuide = ref<GuideItem | null>(null)

function runAction(key: string) {
  const guide = actionGuide.value
  if (!guide) return
  if (key === 'edit') emit('edit', guide)
  else emit('delete', guide)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-primary-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !items.length" class="grid grid-cols-2 gap-3" aria-busy="true">
      <div v-for="i in 6" :key="i" class="h-48 animate-pulse rounded-2xl bg-surface shadow-card" />
    </div>
    <p v-else-if="!items.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      {{ filtered ? 'Tidak ada panduan yang cocok.' : 'Belum ada panduan.' }}
    </p>
    <template v-else>
      <ul aria-label="Panduan" class="grid grid-cols-2 gap-3" :aria-busy="loading">
        <li
          v-for="guide in items"
          :key="`${guide.type}-${guide.id}`"
          class="relative flex min-w-0 flex-col gap-2 rounded-2xl bg-surface p-3 pt-4 shadow-card"
        >
          <span class="flex size-12 items-center justify-center self-center rounded-xl bg-primary-soft">
            <TintedIcon :src="receiptIcon" color="bg-primary" class="size-6" />
          </span>
          <!-- Off while reloading: the form would fill from the old data, and saving it would undo the last save. -->
          <IconButton
            v-if="isAdmin"
            :disabled="loading"
            :label="`Aksi untuk ${guide.title}`"
            aria-haspopup="dialog"
            class="absolute top-1 right-1 size-11"
            @click="actionGuide = guide"
          />
          <p class="mt-1 text-sm font-semibold break-words text-ink-strong">{{ guide.title }}</p>
          <p class="flex flex-wrap gap-1 text-[11px] font-semibold">
            <span
              class="rounded-md px-2 py-0.5"
              :class="guide.type === 'tutorial' ? 'bg-primary-soft text-primary-hover' : 'bg-warning-soft text-warning-strong'"
            >
              {{ guide.type === 'tutorial' ? 'Tutorial' : 'Troubleshoot' }}
            </span>
            <span v-if="isAdmin && guide.status !== 'publish'" class="rounded-md bg-surface-muted px-2 py-0.5 text-ink-muted">Draft</span>
          </p>
          <a
            v-if="guide.file"
            :href="getGuideDownloadUrl(guide)"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="`Unduh ${guide.title}`"
            class="mt-auto flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <!-- The export is upside-down, see AppIcon. -->
            <TintedIcon :src="downloadIcon" color="bg-white" class="size-4 -scale-y-100" />
            Unduh
          </a>
          <p v-else class="mt-auto flex min-h-11 items-center justify-center text-xs text-ink-muted">Tidak ada file</p>
        </li>
      </ul>
      <EntriesMore
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="items.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>

    <ActionSheet
      :open="actionGuide !== null"
      :title="actionGuide?.title ?? ''"
      :actions="ACTIONS"
      @close="actionGuide = null"
      @select="runAction"
    />
  </div>
</template>
