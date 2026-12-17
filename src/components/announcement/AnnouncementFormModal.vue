<script setup lang="ts">
// Writing or editing an announcement (staff only), as a document: the text on a sheet of paper, the settings
// beside it. Not in Figma and not in v1.
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import RichTextEditor from '@/components/ui/RichTextEditor.vue'
import type { AnnouncementCategory, AnnouncementPayload, ManagedAnnouncement } from '@/types/announcement'
import { uploadAnnouncementImage } from '@/services/announcements'

const props = defineProps<{
  open: boolean
  /** null writes a new one. */
  announcement: ManagedAnnouncement | null
  categories: AnnouncementCategory[]
  busy?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: AnnouncementPayload]
}>()

const MAX_TITLE = 200

const title = ref('')
const categoryId = ref(0)
const description = ref('')
const content = ref('')
const state = ref<AnnouncementPayload['state']>('publish')
const uploading = ref(false)
const discarding = ref(false)
const problem = ref<string | null>(null)
const id = useId()

/** The form as it was opened: closing it with changes asks first. */
let saved = ''
const snapshot = () => JSON.stringify([title.value, categoryId.value, description.value, content.value, state.value])

function close() {
  if (snapshot() === saved) emit('close')
  else discarding.value = true
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    const current = props.announcement
    title.value = current?.title ?? ''
    categoryId.value = current?.id_category ?? 0
    description.value = current?.description ?? ''
    content.value = current?.content ?? ''
    state.value = current && current.state !== 'publish' ? 'draft' : 'publish'
    problem.value = null
    discarding.value = false
    saved = snapshot()
  },
  { immediate: true },
)

const submitLabel = computed(() => {
  if (props.busy) return 'Menyimpan…'
  if (state.value === 'draft') return 'Simpan Draft'
  return props.announcement?.state === 'publish' ? 'Simpan' : 'Publikasikan'
})

function submit() {
  if (!title.value.trim()) problem.value = 'Judul wajib diisi.'
  else if (!categoryId.value) problem.value = 'Pilih kategori.'
  else if (!content.value) problem.value = 'Isi pengumuman wajib diisi.'
  else {
    problem.value = null
    emit('submit', {
      title: title.value.trim(),
      id_category: categoryId.value,
      description: description.value.trim(),
      content: content.value,
      state: state.value,
    })
  }
}

const labelClass = 'text-xs font-semibold text-ink-black'
const inputClass =
  'w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20'
</script>

<template>
  <AppModal :open="open" :title="announcement ? 'Ubah Pengumuman' : 'Buat Pengumuman'" :busy="busy" width="w-[1200px]" tall @close="close">
    <form class="flex flex-col gap-4 font-inter" novalidate @submit.prevent="submit">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-6">
        <div class="flex min-w-0 flex-col gap-3">
          <input
            v-model="title"
            type="text"
            aria-label="Judul"
            placeholder="Judul pengumuman"
            :maxlength="MAX_TITLE"
            :disabled="busy"
            class="w-full border-b border-line bg-transparent pb-2 text-xl! font-bold text-ink-black outline-none placeholder:text-control-border focus:border-action-hover md:text-2xl!"
          />
          <!-- v-if: a new document for each announcement that is opened. -->
          <RichTextEditor
            v-if="open"
            v-model="content"
            v-model:uploading="uploading"
            label="Isi pengumuman"
            placeholder="Tulis pengumuman di sini, atau tempel dari Word atau Google Docs…"
            :disabled="busy"
            :upload-image="uploadAnnouncementImage"
          />
        </div>

        <div class="flex flex-col gap-4 lg:sticky lg:top-0 lg:self-start">
          <div class="flex flex-col gap-1.5">
            <label :for="`${id}-category`" :class="labelClass">Kategori</label>
            <AppSelect :id="`${id}-category`" v-model="categoryId" :disabled="busy" :class="inputClass" class="h-10 max-md:h-11">
              <option :value="0" disabled>Pilih kategori</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </AppSelect>
          </div>
          <div class="flex flex-col gap-1.5">
            <label :for="`${id}-state`" :class="labelClass">Status</label>
            <AppSelect :id="`${id}-state`" v-model="state" :disabled="busy" :class="inputClass" class="h-10 max-md:h-11">
              <option value="publish">Publish (semua client)</option>
              <option value="draft">Draft (tim internal)</option>
            </AppSelect>
          </div>
          <div class="flex flex-col gap-1.5">
            <label :for="`${id}-description`" :class="labelClass">Ringkasan (opsional)</label>
            <textarea
              :id="`${id}-description`"
              v-model="description"
              rows="3"
              maxlength="200"
              :disabled="busy"
              placeholder="Satu kalimat di bawah judul. Kosong: diambil dari awal isi."
              :class="inputClass"
              class="py-2"
            />
          </div>
        </div>
      </div>

      <div class="sheet-footer flex items-center justify-end gap-3 border-t border-line bg-surface pt-4 md:sticky md:bottom-[calc(var(--modal-pb)*-1)] md:z-10 md:-mb-(--modal-pb) md:pb-4">
        <p v-if="problem || error" role="alert" class="rounded-lg bg-critical-bg p-3 text-sm font-medium text-critical-text md:mr-auto">
          {{ problem || error }}
        </p>
        <AppButton :disabled="busy" @click="close">Batal</AppButton>
        <AppButton type="submit" variant="primary" :disabled="busy || uploading">{{ submitLabel }}</AppButton>
      </div>
    </form>
  </AppModal>
  <ConfirmDialog
    :open="open && discarding"
    title="Buang perubahan?"
    message="Tulisan yang belum disimpan akan hilang."
    confirm-label="Ya, Buang"
    cancel-label="Lanjut Menulis"
    @confirm="$emit('close')"
    @close="discarding = false"
  />
</template>
