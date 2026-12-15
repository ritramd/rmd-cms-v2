<script setup lang="ts">
// Figma mobile: UI Material (1097:66628) and the sheet behind ⋮ (1097:66823).
import { computed, ref } from 'vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import type { Advertisement } from '@/types/advertisement'
import type { SheetAction } from '@/types/ui'
import { adSchedule, isVideoAd } from '@/utils/advertisement'

const props = defineProps<{
  items: Advertisement[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  /** A search or filter is on, so "no cards" means no match. */
  filtered?: boolean
}>()

const emit = defineEmits<{
  retry: []
  clearFilter: []
  previewMedia: [ad: Advertisement]
  apply: [ad: Advertisement]
  delete: [ad: Advertisement]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const SPOT_STYLES: Record<string, string> = {
  header: 'bg-primary-soft text-primary-hover',
  footer: 'bg-warning-soft text-warning-strong',
  'banner promo': 'bg-success-soft text-success-strong',
}

/** "2026-08-08 10:00:00" → "08-08-2026" */
const createdOn = (ad: Advertisement) => ad.created_at?.split(/[ T]/)[0].split('-').reverse().join('-') || '-'

const brokenFiles = ref(new Set<string>())
const cards = computed(() =>
  props.items.map((ad) => ({
    ad,
    isVideo: isVideoAd(ad),
    broken: !ad.file || brokenFiles.value.has(ad.file),
    schedule: adSchedule(ad),
    spot: ad.spot ? ad.spot[0].toUpperCase() + ad.spot.slice(1) : '-',
    spotStyle: SPOT_STYLES[ad.spot] ?? 'bg-surface-muted text-ink',
  })),
)

const ACTIONS: SheetAction[] = [
  { key: 'preview', label: 'Pratinjau', icon: 'eye' },
  { key: 'apply', label: 'Terapkan / Jadwal', icon: 'line-pencil' },
  { key: 'delete', label: 'Hapus', icon: 'line-trash', danger: true },
]
const readOnly = useReadOnly()
const actions = computed(() => (readOnly.value ? ACTIONS.slice(0, 1) : ACTIONS))
const actionAd = ref<Advertisement | null>(null)

function runAction(key: string) {
  const ad = actionAd.value
  if (!ad) return
  if (key === 'preview') emit('previewMedia', ad)
  else if (key === 'apply') emit('apply', ad)
  else emit('delete', ad)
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
    <div v-else-if="loading && !items.length" class="divide-y divide-line-soft rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 5" :key="i" class="p-4"><div class="h-18 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <div v-else-if="!items.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      <template v-if="filtered">
        <p class="font-bold text-ink-strong">Tidak ada materi yang cocok</p>
        <button type="button" class="min-h-11 px-3 font-bold text-primary-hover hover:underline" @click="$emit('clearFilter')">
          Hapus filter
        </button>
      </template>
      <template v-else>
        <p class="font-bold text-ink-strong">Belum ada materi</p>
        <p v-if="!readOnly" class="mt-1">Ketuk Tambah untuk mengunggah gambar atau video iklan pertama.</p>
      </template>
    </div>
    <template v-else>
      <ul
        aria-label="Materi"
        class="divide-y divide-line-soft overflow-clip rounded-2xl bg-surface shadow-card"
        :aria-busy="loading"
      >
        <li v-for="{ ad, isVideo, broken, schedule, spot, spotStyle } in cards" :key="ad.id" class="flex items-center gap-3 py-3 pr-1 pl-3">
          <button
            type="button"
            :aria-label="`Pratinjau ${ad.description}`"
            class="relative flex h-18 w-14 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
            @click="$emit('previewMedia', ad)"
          >
            <AppIcon v-if="broken" name="package" class="size-6" />
            <video v-else-if="isVideo" :src="ad.file" class="size-full object-cover" muted preload="metadata" @error="brokenFiles.add(ad.file)" />
            <img v-else :src="ad.file" alt="" class="size-full object-cover" loading="lazy" @error="brokenFiles.add(ad.file)" />
            <span v-if="isVideo" class="absolute bottom-1 rounded bg-black/70 px-1 text-[10px] font-bold text-white">VIDEO</span>
          </button>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-ink-strong">{{ ad.advertiser || '-' }}</p>
            <p class="truncate text-xs text-ink-muted">{{ ad.description }}</p>
            <p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
              <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="spotStyle">{{ spot }}</span>
              <span>{{ ad.vmcode.length }} mesin</span>
              <span v-if="schedule !== '-'">{{ schedule }}</span>
            </p>
            <p class="mt-1 text-xs text-ink-muted">Dibuat {{ createdOn(ad) }}</p>
          </div>
          <!-- Off while reloading: the form would fill from the old data, and saving it would undo the last save. -->
          <IconButton
            :disabled="loading"
            :label="`Aksi untuk ${ad.description}`"
            aria-haspopup="dialog"
            class="size-11 shrink-0"
            @click="actionAd = ad"
          />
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
      :open="actionAd !== null"
      :title="actionAd?.advertiser || 'Materi'"
      :subtitle="actionAd?.description"
      :actions="actions"
      @close="actionAd = null"
      @select="runAction"
    />
  </div>
</template>
