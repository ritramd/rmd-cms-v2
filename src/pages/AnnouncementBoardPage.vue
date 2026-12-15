<script setup lang="ts">
// Announcement Board (v1 pages/announcement/index.vue and [...slug].vue): every announcement, filterable by
// category; /announcement/:permalink opens that one. Not in Figma; rows reuse the Pengumuman panel item
// (1097:21887 / 1097:21936). Opening an unread announcement marks it read, as in the bell panel.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AnnouncementItem from '@/components/announcement/AnnouncementItem.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { fetchAnnouncements, markAnnouncementRead } from '@/services/announcements'
import type { Announcement } from '@/types/announcement'

const props = defineProps<{
  permalink?: string
}>()

const router = useRouter()
const { data, loading, error, reload } = useAsyncData(fetchAnnouncements, 'Gagal memuat pengumuman.')

const announcements = computed(() => data.value?.announcements ?? [])
const categories = computed(() => data.value?.categories ?? [])
/** 0 = all categories, as in v1. */
const categoryId = ref(0)
const expandedId = ref<number | null>(null)

const visible = computed(() =>
  categoryId.value === 0 ? announcements.value : announcements.value.filter((a) => a.id_category === categoryId.value),
)

// The design alternates orange / red tiles; tie the color to the category so it stays stable.
const categoryOrder = computed(() => new Map(categories.value.map((c, i) => [c.id, i])))
function toneFor(item: Announcement): 'warning' | 'danger' {
  const index = item.id_category === null ? 0 : (categoryOrder.value.get(item.id_category) ?? item.id_category)
  return index % 2 === 0 ? 'warning' : 'danger'
}

async function markRead(item: Announcement) {
  if (item.read_state === 1 || !data.value) return
  // `data` is a shallowRef: swap the item so the unread dot goes away.
  data.value = {
    ...data.value,
    announcements: data.value.announcements.map((a) => (a.id === item.id ? { ...a, read_state: 1 } : a)),
  }
  try {
    await markAnnouncementRead(item.permalink)
  } catch {
    // The badge recount on the next page load corrects it.
  }
}

function toggle(item: Announcement) {
  const opening = expandedId.value !== item.id
  expandedId.value = opening ? item.id : null
  // Keep the URL shareable, like v1's detail page.
  void router.replace(opening ? `/announcement/${encodeURIComponent(item.permalink)}` : '/announcement')
  if (opening) void markRead(item)
}

// A permalink in the URL opens that announcement once the list is in.
watch(
  [announcements, () => props.permalink],
  ([list, permalink]) => {
    if (!permalink) return
    const item = list.find((a) => a.permalink === permalink)
    if (!item) return
    expandedId.value = item.id
    void markRead(item)
  },
  { immediate: true },
)
</script>

<template>
  <DashboardLayout title="Pengumuman" subtitle="Informasi dan kabar terbaru dari Smartven">
    <div class="flex flex-col gap-6">
      <div data-tour="page-filters" v-if="categories.length" role="tablist" aria-label="Kategori" class="flex flex-wrap gap-2">
        <button
          v-for="c in [{ id: 0, name: 'Semua' }, ...categories]"
          :key="c.id"
          type="button"
          role="tab"
          :aria-selected="categoryId === c.id"
          class="rounded-xl px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="
            categoryId === c.id
              ? 'bg-primary font-bold text-white shadow-primary'
              : 'bg-surface font-medium text-ink shadow-card hover:bg-surface-muted'
          "
          @click="categoryId = c.id"
        >
          {{ c.name }}
        </button>
      </div>

      <section data-tour="page-content" class="rounded-2xl bg-surface p-4 md:p-8 shadow-card">
<div v-if="loading" class="flex flex-col gap-4" aria-busy="true">
          <div v-for="n in 5" :key="n" class="h-14 animate-pulse rounded-xl bg-surface-muted" />
        </div>
        <div v-else-if="error" class="flex flex-col items-center gap-3 py-12">
          <p class="text-sm font-medium text-danger-strong">{{ error }}</p>
          <AppButton variant="primary" @click="reload">Coba Lagi</AppButton>
        </div>
        <p v-else-if="!visible.length" class="py-12 text-center text-sm text-ink-muted">
          Belum ada pengumuman{{ categoryId ? ' di kategori ini' : '' }}.
        </p>
        <ul v-else class="divide-y divide-line-soft">
          <AnnouncementItem
            v-for="item in visible"
            :key="item.id"
            :announcement="item"
            :open="expandedId === item.id"
            :tone="toneFor(item)"
            detailed
            class="py-4 first:pt-0 last:pb-0"
            @toggle="toggle(item)"
          />
        </ul>
      </section>
    </div>
  </DashboardLayout>
</template>
