<script setup lang="ts">
// Writing or editing an announcement (staff only). Not in Figma and not in v1; follows the FAQ form.
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { AnnouncementCategory, AnnouncementPayload, ManagedAnnouncement } from '@/types/announcement'
import { htmlToEditableText, sanitizeHtml, textToHtml } from '@/utils/html'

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
const previewing = ref(false)
const problem = ref<string | null>(null)
const id = useId()

watch(
  () => props.open,
  (open) => {
    if (!open) return
    const current = props.announcement
    title.value = current?.title ?? ''
    categoryId.value = current?.id_category ?? 0
    description.value = current?.description ?? ''
    content.value = current ? htmlToEditableText(current.content) : ''
    state.value = current && current.state !== 'publish' ? 'draft' : 'publish'
    previewing.value = false
    problem.value = null
  },
  { immediate: true },
)

const preview = computed(() => sanitizeHtml(textToHtml(content.value)))
const submitLabel = computed(() => {
  if (props.busy) return 'Menyimpan…'
  if (state.value === 'draft') return 'Simpan Draft'
  return props.announcement?.state === 'publish' ? 'Simpan' : 'Publikasikan'
})

function submit() {
  if (!title.value.trim()) problem.value = 'Judul wajib diisi.'
  else if (!categoryId.value) problem.value = 'Pilih kategori.'
  else if (!content.value.trim()) problem.value = 'Isi pengumuman wajib diisi.'
  else {
    problem.value = null
    emit('submit', {
      title: title.value.trim(),
      id_category: categoryId.value,
      description: description.value.trim(),
      content: textToHtml(content.value),
      state: state.value,
    })
  }
}

const labelClass = 'text-xs font-semibold text-ink-black'
const inputClass =
  'w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20'
const modeClass = (on: boolean) => (on ? 'bg-surface text-ink-black shadow-xs' : 'text-ink hover:text-ink-black')
</script>

<template>
  <AppModal :open="open" :title="announcement ? 'Ubah Pengumuman' : 'Buat Pengumuman'" :busy="busy" width="w-[720px]" @close="$emit('close')">
    <form class="flex flex-col gap-4 font-inter" novalidate @submit.prevent="submit">
      <div class="flex flex-col gap-1.5">
        <label :for="`${id}-title`" :class="labelClass">Judul</label>
        <input :id="`${id}-title`" v-model="title" type="text" :maxlength="MAX_TITLE" :disabled="busy" :class="inputClass" class="h-10 max-md:h-11" />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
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
            <option value="publish">Publish (tampil ke semua client)</option>
            <option value="draft">Draft (hanya tim internal)</option>
          </AppSelect>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label :for="`${id}-description`" :class="labelClass">Ringkasan (opsional)</label>
        <input
          :id="`${id}-description`"
          v-model="description"
          type="text"
          maxlength="200"
          :disabled="busy"
          placeholder="Satu kalimat di bawah judul. Kosong: diambil dari awal isi."
          :class="inputClass"
          class="h-10 max-md:h-11"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <label :for="`${id}-content`" :class="labelClass">Isi</label>
          <div class="flex items-center gap-1 rounded-lg bg-surface-muted p-0.5 text-xs">
            <button type="button" class="rounded-md px-2.5 py-1 font-medium transition-colors max-md:min-h-11 max-md:px-4" :class="modeClass(!previewing)" :aria-pressed="!previewing" @click="previewing = false">
              Tulis
            </button>
            <button type="button" class="rounded-md px-2.5 py-1 font-medium transition-colors max-md:min-h-11 max-md:px-4" :class="modeClass(previewing)" :aria-pressed="previewing" @click="previewing = true">
              Pratinjau
            </button>
          </div>
        </div>
        <textarea
          v-show="!previewing"
          :id="`${id}-content`"
          v-model="content"
          rows="9"
          :disabled="busy"
          :class="inputClass"
          class="py-3"
          :aria-describedby="`${id}-hint`"
        />
        <div
          v-if="previewing"
          class="min-h-[206px] rounded-lg border border-line bg-surface-muted p-3 text-sm leading-relaxed break-words text-ink [&_a]:text-action-hover [&_a]:underline [&_img]:mt-2 [&_img]:h-auto [&_img]:w-full [&_img]:rounded-lg [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-2 [&_ul]:list-disc"
          v-html="preview || 'Belum ada isi untuk ditampilkan.'"
        />
        <p :id="`${id}-hint`" class="text-xs text-ink">
          Baris kosong memisahkan paragraf. HTML sederhana seperti &lt;b&gt;, &lt;ul&gt;, &lt;a&gt;, dan &lt;img&gt; juga bisa dipakai.
        </p>
      </div>

      <p v-if="problem || error" role="alert" class="rounded-lg bg-critical-bg p-3 text-sm font-medium text-critical-text">
        {{ problem || error }}
      </p>

      <div class="sheet-footer flex items-center justify-end gap-3 border-t border-line pt-4">
        <AppButton :disabled="busy" @click="$emit('close')">Batal</AppButton>
        <AppButton type="submit" variant="primary" :disabled="busy">{{ submitLabel }}</AppButton>
      </div>
    </form>
  </AppModal>
</template>
