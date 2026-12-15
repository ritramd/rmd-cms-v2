<script setup lang="ts">
// Draft Planogram: saved slot layouts ("template"), to apply to machines from their planogram page
// (v1 pages/kelola-vending/draft-planogram/index.vue, same path). Not in Figma.
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import TemplateExcelUpload from '@/components/planogram-template/TemplateExcelUpload.vue'
import DeleteButton from '@/components/products/DeleteButton.vue'
import EditButton from '@/components/products/EditButton.vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import IconButton from '@/components/ui/IconButton.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useQueryData } from '@/composables/useQueryData'
import { useTemplateUpload } from '@/composables/useTemplateUpload'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchPlanogramProducts } from '@/services/planogram'
import { deleteTemplate, fetchTemplate, fetchTemplates } from '@/services/planogramTemplate'
import type { PlanogramTemplateSummary, TemplateUpload } from '@/types/planogramTemplate'
import type { SheetAction } from '@/types/ui'
import { formatWibDateTime } from '@/utils/format'
import { downloadPlanogramXlsx } from '@/utils/planogramExcel'
import { toTemplateProduct } from '@/utils/planogramTemplate'

const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()
const uploads = useTemplateUpload()

/** Another client's templates, for staff who come from one of its machines; empty is the account's own client. */
const clientId = computed(() => Number(route.query.clientId) || null)
const editorLink = (id: number | 'baru') => ({
  name: 'draft-planogram-editor',
  params: { id },
  query: clientId.value ? { clientId: clientId.value } : {},
})

const { data, loading, error, reload } = useQueryData(() => clientId.value, fetchTemplates, 'Gagal memuat template.')
const templates = computed(() => data.value ?? [])

const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')
function notify(message: string, variant: 'success' | 'error' = 'success') {
  toastVariant.value = variant
  toast.value = message
}

const loadProducts = async () => (await fetchPlanogramProducts(clientId.value)).map(toTemplateProduct)

function openUpload(upload: TemplateUpload) {
  uploads.hand(upload)
  void router.push(editorLink('baru'))
}

const downloadingId = ref<number | null>(null)
async function download(template: PlanogramTemplateSummary) {
  downloadingId.value = template.id
  try {
    const detail = await fetchTemplate(template.id, clientId.value)
    await downloadPlanogramXlsx(detail.slots, new Map(detail.products.map((p) => [p.id, p])), detail.name)
  } catch (err) {
    notify(err instanceof ApiError ? err.message : 'Gagal mengunduh template.', 'error')
  } finally {
    downloadingId.value = null
  }
}

const deleting = ref<PlanogramTemplateSummary | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

function askDelete(template: PlanogramTemplateSummary) {
  deleteError.value = null
  deleting.value = template
}
async function confirmDelete() {
  if (!deleting.value) return
  deleteBusy.value = true
  deleteError.value = null
  try {
    await deleteTemplate(deleting.value.id, clientId.value)
    deleting.value = null
    notify('Template dihapus.')
    void reload()
  } catch (err) {
    deleteError.value = err instanceof ApiError ? err.message : 'Gagal menghapus template.'
  } finally {
    deleteBusy.value = false
  }
}

// Phones: the actions behind a card's ⋮.
const ACTIONS: SheetAction[] = [
  { key: 'edit', label: 'Ubah Template', icon: 'line-pencil' },
  { key: 'download', label: 'Download Excel', icon: 'download' },
  { key: 'delete', label: 'Hapus Template', icon: 'line-trash', danger: true },
]
const actionTemplate = ref<PlanogramTemplateSummary | null>(null)
function runAction(key: string) {
  const template = actionTemplate.value
  if (!template) return
  if (key === 'edit') void router.push(editorLink(template.id))
  else if (key === 'download') void download(template)
  else askDelete(template)
}

const newLinkClass =
  'inline-flex items-center justify-center rounded-xl bg-action px-5 py-[11px] text-sm font-bold whitespace-nowrap text-white shadow-primary transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover max-lg:min-h-11'
const thClass = 'px-6 py-4 text-xs font-semibold text-ink'
</script>

<template>
  <DashboardLayout title="Draft Planogram">
    <template #header><PageHeader title="Draft Planogram" /></template>

    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <p class="max-w-2xl text-sm text-ink">
        Simpan susunan slot sebagai template, lalu terapkan ke mesin dari halaman Planogram mesin itu.
      </p>
      <div class="flex shrink-0 gap-3 max-md:*:flex-1" data-tour="page-action">
        <TemplateExcelUpload :load-products="loadProducts" @upload="openUpload" @error="notify($event, 'error')" />
        <RouterLink :to="editorLink('baru')" :class="newLinkClass">Template Baru</RouterLink>
      </div>
    </div>

    <div data-tour="page-content">
      <div
        v-if="loading"
        class="h-64 animate-pulse rounded-2xl bg-surface shadow-card"
        role="status"
        aria-label="Memuat template"
      />
      <StatePanel
        v-else-if="error"
        variant="error"
        title="Template tidak bisa dimuat"
        :description="error"
        @retry="reload"
      />
      <StatePanel
        v-else-if="!templates.length"
        title="Belum ada template"
        description="Buat template baru, upload Excel, atau simpan planogram mesin dari halaman Planogram."
      />
      <ul
        v-else-if="isMobile"
        aria-label="Template planogram"
        class="divide-y divide-line overflow-clip rounded-2xl bg-surface font-inter shadow-card"
      >
        <li v-for="template in templates" :key="template.id" class="flex items-center gap-2 pr-1">
          <RouterLink
            :to="editorLink(template.id)"
            class="min-w-0 flex-1 py-3 pl-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover"
          >
            <span class="block text-sm font-semibold break-words text-ink-black">{{ template.name }}</span>
            <span class="mt-0.5 block text-xs text-ink">
              {{ template.slotCount }} slot · {{ formatWibDateTime(template.updatedAt) }}
            </span>
          </RouterLink>
          <IconButton
            :label="`Aksi untuk ${template.name}`"
            aria-haspopup="dialog"
            class="size-11 shrink-0"
            @click="actionTemplate = template"
          />
        </li>
      </ul>
      <section v-else class="overflow-x-auto rounded-2xl border border-line bg-surface font-inter shadow-card">
        <table class="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr class="border-b border-line">
              <th scope="col" :class="thClass">Nama Template</th>
              <th scope="col" :class="thClass">Jumlah Slot</th>
              <th scope="col" :class="thClass">Tipe Mesin</th>
              <th scope="col" :class="thClass">Terakhir Diubah</th>
              <th scope="col" :class="thClass" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="template in templates"
              :key="template.id"
              class="border-t border-line text-ink first:border-t-0 hover:bg-surface-muted/50"
            >
              <td class="px-6 py-3">
                <RouterLink
                  :to="editorLink(template.id)"
                  class="font-semibold text-ink-black hover:text-action-hover hover:underline"
                >
                  {{ template.name }}
                </RouterLink>
              </td>
              <td class="px-6 py-3">{{ template.slotCount }}</td>
              <td class="px-6 py-3">{{ template.machineType ?? 'Semua tipe' }}</td>
              <td class="px-6 py-3 whitespace-nowrap">{{ formatWibDateTime(template.updatedAt) }}</td>
              <td class="px-6 py-3">
                <div class="flex justify-end gap-2">
                  <EditButton :label="`Ubah ${template.name}`" @click="router.push(editorLink(template.id))" />
                  <button
                    type="button"
                    :aria-label="`Download ${template.name}`"
                    :title="`Download ${template.name}`"
                    :disabled="downloadingId === template.id"
                    class="rounded-xl bg-surface-muted p-2.5 shadow-hairline transition-colors hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-50"
                    @click="download(template)"
                  >
                    <AppIcon name="download" class="size-4" />
                  </button>
                  <DeleteButton :label="`Hapus ${template.name}`" @click="askDelete(template)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <ActionSheet
      :open="actionTemplate !== null"
      :title="actionTemplate?.name ?? ''"
      :actions="ACTIONS"
      @close="actionTemplate = null"
      @select="runAction"
    />
    <ConfirmDialog
      :open="deleting !== null"
      title="Hapus Template?"
      :message="`Template “${deleting?.name ?? ''}” akan dihapus. Planogram mesin yang sudah memakainya tidak ikut berubah.`"
      :busy="deleteBusy"
      :error="deleteError"
      @confirm="confirmDelete"
      @close="deleting = null"
    />
    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
