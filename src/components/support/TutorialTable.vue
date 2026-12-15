<script setup lang="ts">
// Figma: Tutorial & Troubleshoot table (1097:27510)
// Legacy parity: rmd-cms/components/bantuan/tutorial.vue & rmd-cms/components/bantuan/troubleshoot.vue
import { computed } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import { getGuideDownloadUrl } from '@/services/support'
import type { GuideItem } from '@/types/support'

const props = withDefaults(
  defineProps<{
    items: GuideItem[]
    totalItems: number
    loading?: boolean
    error?: string | null
    isAdmin?: boolean
    /** A search or filter is applied, so "no rows" means no match. */
    filtered?: boolean
  }>(),
  {
    loading: false,
    error: null,
    isAdmin: false,
  },
)

const emit = defineEmits<{
  add: []
  edit: [item: GuideItem]
  delete: [item: GuideItem]
  retry: []
}>()

const page = defineModel<number>('page', { default: 1 })
const perPage = defineModel<number>('perPage', { default: 10 })

const totalPages = computed(() => Math.max(1, Math.ceil(props.totalItems / perPage.value)))
const startIndex = computed(() => (page.value - 1) * perPage.value + 1)

const thClass = 'px-6 py-4 text-xs font-semibold uppercase tracking-wider text-ink'
const actionClass =
  'flex size-8 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover'
</script>

<template>
  <section class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-6 md:pt-[29px] md:pb-6 font-inter shadow-card md:px-8">
    <!-- Top toolbar: Entries select (Figma 1097:27512) + Admin action -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <EntriesSelect v-model="perPage" />

      <AppButton v-if="isAdmin" variant="primary" icon="add" @click="emit('add')">
        Tambah Dokumen
      </AppButton>
    </div>

    <!-- Table (Figma 1097:27524) -->
    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[680px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" class="w-20" :class="thClass">No</th>
            <th scope="col" :class="thClass">Judul Panduan</th>
            <th scope="col" class="w-36" :class="thClass">Kategori</th>
            <th v-if="isAdmin" scope="col" class="w-28" :class="thClass">Status</th>
            <th scope="col" class="w-40 text-right" :class="thClass">Aksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <!-- Loading skeleton -->
          <template v-if="loading">
            <tr v-for="i in 5" :key="`skeleton-${i}`" class="animate-pulse border-t border-line first:border-t-0">
              <td class="px-6 py-4"><div class="h-4 w-6 rounded bg-canvas" /></td>
              <td class="px-6 py-4"><div class="h-4 w-3/4 rounded bg-canvas" /></td>
              <td class="px-6 py-4"><div class="h-5 w-20 rounded-md bg-canvas" /></td>
              <td v-if="isAdmin" class="px-6 py-4"><div class="h-5 w-16 rounded-md bg-canvas" /></td>
              <td class="px-6 py-4"><div class="ml-auto h-4 w-12 rounded bg-canvas" /></td>
            </tr>
          </template>

          <!-- Error State -->
          <tr v-else-if="error">
            <td :colspan="isAdmin ? 5 : 4" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="emit('retry')">
                Coba lagi
              </button>
            </td>
          </tr>

          <!-- Empty State -->
          <tr v-else-if="items.length === 0">
            <td :colspan="isAdmin ? 5 : 4" class="py-16 text-center text-ink">
              {{ filtered ? 'Tidak ada data panduan yang cocok dengan kriteria pencarian.' : 'Belum ada panduan.' }}
            </td>
          </tr>

          <!-- Data rows -->
          <tr
            v-for="(guide, index) in items"
            v-else
            :key="`${guide.type}-${guide.id}`"
            class="border-t border-line transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td class="px-6 py-4 text-ink">{{ startIndex + index }}</td>

            <td class="px-6 py-4 font-medium text-ink">
              {{ guide.title }}
            </td>

            <td class="px-6 py-4 whitespace-nowrap">
              <span
                class="inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold"
                :class="
                  guide.type === 'tutorial'
                    ? 'bg-selected-bg text-selected-text'
                    : 'bg-info-bg text-info-text'
                "
              >
                {{ guide.type === 'tutorial' ? 'Tutorial' : 'Troubleshoot' }}
              </span>
            </td>

            <td v-if="isAdmin" class="px-6 py-4 whitespace-nowrap">
              <span
                class="inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold"
                :class="
                  guide.status === 'publish'
                    ? 'bg-online-bg text-online-text'
                    : 'bg-surface-muted text-ink'
                "
              >
                {{ guide.status === 'publish' ? 'Publish' : 'Draft' }}
              </span>
            </td>

            <td class="px-6 py-4 text-right">
              <div class="flex items-center justify-end gap-2">
                <a
                  v-if="guide.file"
                  :href="getGuideDownloadUrl(guide)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-action-hover shadow-hairline transition hover:bg-surface-muted"
                  title="Unduh PDF"
                >
                  <AppIcon name="download" class="size-3.5" />
                  <span>Unduh PDF</span>
                </a>
                <span v-else class="text-xs text-ink">Tidak ada file</span>

                <template v-if="isAdmin">
                  <button
                    type="button"
                    :class="actionClass"
                    class="text-ink hover:bg-surface-muted hover:text-action-hover"
                    :aria-label="`Edit ${guide.title}`"
                    title="Ubah dokumen"
                    @click="emit('edit', guide)"
                  >
                    <AppIcon name="line-pencil" class="size-4" />
                  </button>
                  <button
                    type="button"
                    :class="actionClass"
                    class="text-critical-text hover:bg-critical-bg"
                    :aria-label="`Hapus ${guide.title}`"
                    title="Hapus dokumen"
                    @click="emit('delete', guide)"
                  >
                    <AppIcon name="line-trash" class="size-4" />
                  </button>
                </template>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="perPage"
      :count="items.length"
      :total="totalItems"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
