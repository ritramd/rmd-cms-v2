<script setup lang="ts">
// Announcement Board (v1 pages/announcement/index.vue and [...slug].vue): every announcement, filterable by
// category; /announcement/:permalink opens that one. Not in Figma; rows reuse the Pengumuman panel item
// (1097:21887 / 1097:21936). Opening an unread announcement marks it read, as in the bell panel.
// Staff (canManageAnnouncement) also write, edit and delete them here, and see the drafts.
import { computed, defineAsyncComponent, onMounted, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import AnnouncementItem from '@/components/announcement/AnnouncementItem.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import { useReadOnly } from '@/composables/useReadOnly'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncementCategories,
  fetchAnnouncements,
  fetchManagedAnnouncements,
  markAnnouncementRead,
  updateAnnouncement,
} from '@/services/announcements'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import type { Announcement, AnnouncementCategory, AnnouncementPayload, ManagedAnnouncement } from '@/types/announcement'
import { canManageAnnouncement } from '@/utils/access'
import { formatWibDateTime } from '@/utils/format'

// Staff only and heavy (the editor): clients don't download it.
const AnnouncementFormModal = defineAsyncComponent(() => import('@/components/announcement/AnnouncementFormModal.vue'))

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

// The design alternates two icons; tie the icon to the category so it stays stable.
const categoryOrder = computed(() => new Map(categories.value.map((c, i) => [c.id, i])))
function iconFor(item: Announcement): 'restock' | 'power-off' {
  const index = item.id_category === null ? 0 : (categoryOrder.value.get(item.id_category) ?? item.id_category)
  return index % 2 === 0 ? 'restock' : 'power-off'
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

// ── Staff: write, edit, delete ──
const readOnly = useReadOnly()
const canManage = computed(() => canManageAnnouncement(getSession()) && !readOnly.value)
const drafts = shallowRef<ManagedAnnouncement[]>([])
const draftsError = ref<string | null>(null)
/** Every category, also those without an announcement (the list above may have none yet). */
const formCategories = shallowRef<AnnouncementCategory[]>([])
const success = ref<string | null>(null)

const messageOf = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

async function loadDrafts() {
  draftsError.value = null
  try {
    drafts.value = (await fetchManagedAnnouncements()).filter((a) => a.state !== 'publish')
  } catch (err) {
    drafts.value = []
    draftsError.value = messageOf(err, 'Gagal memuat draft pengumuman.')
  }
}

onMounted(() => {
  if (!canManage.value) return
  void loadDrafts()
  fetchAnnouncementCategories()
    .then((list) => (formCategories.value = list))
    .catch(() => undefined) // the form falls back on the board's own categories
})

const formOpen = ref(false)
const editing = ref<ManagedAnnouncement | null>(null)
const formBusy = ref(false)
const formError = ref<string | null>(null)

function openForm(item: ManagedAnnouncement | null) {
  editing.value = item
  formError.value = null
  formOpen.value = true
}

async function save(payload: AnnouncementPayload) {
  formBusy.value = true
  formError.value = null
  try {
    if (editing.value) await updateAnnouncement(editing.value.id, payload)
    else await createAnnouncement(payload)
  } catch (err) {
    formError.value = messageOf(err, 'Gagal menyimpan pengumuman.')
    return
  } finally {
    formBusy.value = false
  }
  formOpen.value = false
  success.value = payload.state === 'publish' ? 'Pengumuman sudah tampil ke semua client.' : 'Draft pengumuman tersimpan.'
  void Promise.all([reload(), loadDrafts()])
}

const deleting = ref<ManagedAnnouncement | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

function askDelete(item: ManagedAnnouncement) {
  deleteError.value = null
  deleting.value = item
}

async function confirmDelete() {
  if (!deleting.value) return
  deleteBusy.value = true
  deleteError.value = null
  try {
    await deleteAnnouncement(deleting.value.id)
  } catch (err) {
    deleteError.value = messageOf(err, 'Gagal menghapus pengumuman.')
    return
  } finally {
    deleteBusy.value = false
  }
  deleting.value = null
  success.value = 'Pengumuman dihapus.'
  void Promise.all([reload(), loadDrafts()])
}

const { isMobile } = useBreakpoint()
</script>

<template>
  <DashboardLayout title="Pengumuman" subtitle="Informasi dan kabar terbaru dari Smartven">
    <div class="flex flex-col gap-6">
      <div v-if="canManage && !isMobile" class="flex justify-end">
        <AppButton data-tour="page-action" variant="primary" icon="add" @click="openForm(null)">
          Buat Pengumuman
        </AppButton>
      </div>

      <section v-if="canManage && (drafts.length || draftsError)" class="rounded-2xl bg-surface p-4 shadow-card md:p-8">
        <h2 class="text-lg font-bold text-ink-black">Draft</h2>
        <p v-if="draftsError" role="alert" class="mt-2 text-sm text-ink">
          {{ draftsError }}
          <button type="button" class="ml-1 font-bold text-action-hover hover:underline max-md:min-h-11" @click="loadDrafts">Coba lagi</button>
        </p>
        <ul v-else aria-label="Draft pengumuman" class="mt-2 divide-y divide-line">
          <li v-for="draft in drafts" :key="draft.id" class="flex items-center justify-between gap-4 py-4 last:pb-0 max-md:flex-col max-md:items-stretch">
            <div class="min-w-0">
              <p class="text-sm font-bold break-words text-ink-black">{{ draft.title }}</p>
              <p class="mt-1 text-xs text-ink">
                {{ [draft.category, formatWibDateTime(draft.updated_at ?? draft.created_at)].filter(Boolean).join(' · ') }}
              </p>
            </div>
            <div class="flex shrink-0 gap-3 max-md:*:flex-1 max-md:*:justify-center">
              <AppButton @click="openForm(draft)">Ubah</AppButton>
              <AppButton @click="askDelete(draft)">Hapus</AppButton>
            </div>
          </li>
        </ul>
      </section>

      <div data-tour="page-filters" v-if="categories.length" role="tablist" aria-label="Kategori" class="flex flex-wrap gap-2">
        <button
          v-for="c in [{ id: 0, name: 'Semua' }, ...categories]"
          :key="c.id"
          type="button"
          role="tab"
          :aria-selected="categoryId === c.id"
          class="rounded-xl px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
          :class="
            categoryId === c.id
              ? 'bg-action font-bold text-white shadow-primary'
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
          <p class="text-sm font-medium text-offline-text">{{ error }}</p>
          <AppButton variant="primary" @click="reload">Coba Lagi</AppButton>
        </div>
        <p v-else-if="!visible.length" class="py-12 text-center text-sm text-ink">
          Belum ada pengumuman{{ categoryId ? ' di kategori ini' : '' }}.
        </p>
        <ul v-else class="divide-y divide-line">
          <AnnouncementItem
            v-for="item in visible"
            :key="item.id"
            :announcement="item"
            :open="expandedId === item.id"
            :icon="iconFor(item)"
            detailed
            class="py-4 first:pt-0 last:pb-0"
            @toggle="toggle(item)"
          >
            <template v-if="canManage" #actions>
              <AppButton @click="openForm(item)">Ubah</AppButton>
              <AppButton @click="askDelete(item)">Hapus</AppButton>
            </template>
          </AnnouncementItem>
        </ul>
      </section>
    </div>

    <template v-if="canManage">
      <AnnouncementFormModal
        :open="formOpen"
        :announcement="editing"
        :categories="formCategories.length ? formCategories : categories"
        :busy="formBusy"
        :error="formError"
        @close="formOpen = false"
        @submit="save"
      />
      <ConfirmDialog
        :open="deleting !== null"
        title="Hapus pengumuman?"
        :message="`'${deleting?.title ?? ''}' akan hilang untuk semua client.`"
        :busy="deleteBusy"
        :error="deleteError"
        @confirm="confirmDelete"
        @close="deleting = null"
      />
      <AppToast v-model="success" variant="success" />
    </template>
    <FloatingAddButton v-if="canManage && isMobile" data-tour="page-action" label="Buat Pengumuman" @click="openForm(null)" />
  </DashboardLayout>
</template>
