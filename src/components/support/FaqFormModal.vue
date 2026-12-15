<script setup lang="ts">
// Modal for adding or editing an FAQ entry (Super Admin only).
// Mirrored from legacy rmd-cms/pages/faq/index.vue without external TinyMCE dependency.
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { FaqItem, FaqPayload } from '@/types/support'
import { sanitizeHtml } from '@/utils/html'

const props = defineProps<{
  open: boolean
  faq?: FaqItem | null
  busy?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: { id?: number } & FaqPayload]
}>()

const question = ref('')
const answer = ref('')
const status = ref<'publish' | 'draft'>('publish')
const previewMode = ref(false)
const validationError = ref<string | null>(null)

const questionId = useId()
const answerId = useId()
const statusId = useId()

const isEdit = computed(() => !!props.faq)
const modalTitle = computed(() => (isEdit.value ? 'Ubah FAQ' : 'Tambah FAQ'))
const sanitizedPreview = computed(() => sanitizeHtml(answer.value))

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    if (props.faq) {
      question.value = props.faq.question
      answer.value = props.faq.answer
      status.value = props.faq.status === 'draft' ? 'draft' : 'publish'
    } else {
      question.value = ''
      answer.value = ''
      status.value = 'publish'
    }
    previewMode.value = false
    validationError.value = null
  },
  { immediate: true },
)

function onSubmit() {
  const q = question.value.trim()
  const a = answer.value.trim()
  if (!q || !a) {
    validationError.value = 'Pertanyaan dan jawaban wajib diisi.'
    return
  }
  validationError.value = null
  emit('submit', {
    id: props.faq?.id,
    question: q,
    answer: a,
    status: status.value,
  })
}
</script>

<template>
  <AppModal
    :open="open"
    :title="modalTitle"
    :busy="busy"
    width="w-[640px]"
    @close="$emit('close')"
  >
    <form class="flex flex-col gap-4 font-inter" novalidate @submit.prevent="onSubmit">
      <div
        v-if="validationError || error"
        role="alert"
        class="rounded-lg bg-offline-bg p-3 text-xs font-medium text-offline-text"
      >
        {{ validationError || error }}
      </div>

      <div class="flex flex-col gap-1.5">
        <label :for="questionId" class="text-xs font-semibold text-ink-black">Pertanyaan</label>
        <textarea
          :id="questionId"
          v-model="question"
          rows="2"
          required
          :disabled="busy"
          placeholder="Masukkan pertanyaan yang sering diajukan..."
          class="rounded-lg border border-control-border bg-surface p-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <label :for="answerId" class="text-xs font-semibold text-ink-black">Jawaban</label>
          <div class="flex items-center gap-1 rounded-lg bg-surface-muted p-0.5 text-xs">
            <button
              type="button"
              class="rounded-md px-2.5 py-1 font-medium transition-colors"
              :class="!previewMode ? 'bg-surface text-ink-black shadow-xs' : 'text-ink hover:text-ink-black'"
              @click="previewMode = false"
            >
              Tulis
            </button>
            <button
              type="button"
              class="rounded-md px-2.5 py-1 font-medium transition-colors"
              :class="previewMode ? 'bg-surface text-ink-black shadow-xs' : 'text-ink hover:text-ink-black'"
              @click="previewMode = true"
            >
              Preview
            </button>
          </div>
        </div>

        <textarea
          v-if="!previewMode"
          :id="answerId"
          v-model="answer"
          rows="6"
          required
          :disabled="busy"
          placeholder="Tulis jawaban FAQ (mendukung teks biasa maupun HTML sederhana seperti <p>, <ul>, <b>, <a>)..."
          class="rounded-lg border border-control-border bg-surface p-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
        <div
          v-else
          class="min-h-[146px] rounded-lg border border-line bg-surface-muted p-3 text-sm leading-relaxed text-ink [&_a]:text-action-hover [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5"
          v-html="sanitizedPreview || '<span class=\'text-ink\'>Belum ada jawaban untuk dipratinjau.</span>'"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <label :for="statusId" class="text-xs font-semibold text-ink-black">Status Publikasi</label>
        <AppSelect
          :id="statusId"
          v-model="status"
          :disabled="busy"
          chevron-class="right-3"
          class="h-10 w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        >
          <option value="publish">Publish (Terlihat oleh pengguna)</option>
          <option value="draft">Draft (Hanya admin)</option>
        </AppSelect>
      </div>

      <div class="mt-2 flex items-center justify-end gap-3 border-t border-line pt-4">
        <AppButton type="button" :disabled="busy" @click="$emit('close')">
          Batal
        </AppButton>
        <AppButton type="submit" variant="primary" :disabled="busy || !question.trim() || !answer.trim()">
          {{ busy ? 'Menyimpan…' : isEdit ? 'Update' : 'Simpan' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
