<script setup lang="ts">
// Draft Planogram: saved slot layouts ("template"), to apply to machines from their planogram page
// (v1 pages/kelola-vending/draft-planogram/index.vue, same path). Not in Figma.
// First the machine types; ?type=<type> lists the templates of one, and ?draft=<id> is the one shown beside them.
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import SlotRack from '@/components/planogram-template/SlotRack.vue'
import TemplateExcelUpload from '@/components/planogram-template/TemplateExcelUpload.vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import IconButton from '@/components/ui/IconButton.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useQueryData } from '@/composables/useQueryData'
import { useTemplateUpload } from '@/composables/useTemplateUpload'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchKelolaVendingMachines } from '@/services/kelolaVending'
import { fetchPlanogram, fetchPlanogramProducts } from '@/services/planogram'
import { getSession } from '@/services/auth'
import { deleteTemplate, fetchTemplate, fetchTemplates, setTemplateLock } from '@/services/planogramTemplate'
import type { PlanogramTemplate, PlanogramTemplateSummary, RackTile, TemplateUpload } from '@/types/planogramTemplate'
import type { SheetAction } from '@/types/ui'
import { canLockDraft, hasAnyPackage } from '@/utils/access'
import { formatWibDateTime } from '@/utils/format'
import { downloadPlanogramXlsx } from '@/utils/planogramExcel'
import {
  machinesFor,
  machineTypeImage,
  machineTypeLabel,
  NO_MACHINE_TYPE,
  toTemplateProduct,
} from '@/utils/planogramTemplate'
import { downloadPlanogramWorksheet } from '@/utils/planogramWorksheet'

const route = useRoute()
const router = useRouter()
const { isWide } = useBreakpoint()
const uploads = useTemplateUpload()

/** Another client's templates, for staff who come from one of its machines; empty is the account's own client. */
const clientId = computed(() => Number(route.query.clientId) || null)
const clientQuery = computed(() => (clientId.value ? { clientId: clientId.value } : {}))
const editorLink = (id: number) => ({ name: 'draft-planogram-editor', params: { id }, query: clientQuery.value })
const newLink = (type: string) => ({
  name: 'draft-planogram-editor',
  params: { id: 'baru' },
  query: { ...clientQuery.value, type },
})
const listLink = (type?: string, draft?: number) => ({ query: { ...clientQuery.value, type, draft } })

const { data, loading, error, reload } = useQueryData(
  () => clientId.value,
  async (client) => {
    const [templates, machines] = await Promise.all([fetchTemplates(client), fetchKelolaVendingMachines()])
    return { templates, machines: machinesFor(machines, client) }
  },
  'Gagal memuat template.',
)

// ── Machine types ──
interface TypeGroup {
  type: string
  machines: number
  templates: PlanogramTemplateSummary[]
}
const groups = computed<TypeGroup[]>(() => {
  const map = new Map<string, TypeGroup>()
  const group = (machineType?: string | null) => {
    const type = machineType || NO_MACHINE_TYPE
    if (!map.has(type)) map.set(type, { type, machines: 0, templates: [] })
    return map.get(type)!
  }
  for (const machine of data.value?.machines ?? []) group(machine.type_machine).machines++
  for (const template of data.value?.templates ?? []) group(template.machineType).templates.push(template)
  return [...map.values()].sort((a, b) => b.machines - a.machines)
})
const type = computed(() => (typeof route.query.type === 'string' ? route.query.type : null))
const templates = computed(() => groups.value.find((group) => group.type === type.value)?.templates ?? [])

// ── The template shown beside the list, on wide screens ──
const shown = computed(
  () => templates.value.find((template) => template.id === Number(route.query.draft)) ?? templates.value[0] ?? null,
)
const {
  data: detail,
  error: detailError,
  reload: reloadDetail,
} = useQueryData(
  () => (isWide.value ? (shown.value?.id ?? null) : null),
  async (id): Promise<PlanogramTemplate | null> => (id ? fetchTemplate(id, clientId.value) : null),
  'Gagal memuat template.',
)
const tiles = computed<RackTile[]>(() => {
  const products = new Map(detail.value?.products.map((product) => [product.id, product]))
  return (detail.value?.slots ?? []).map(({ slot, product_id, capacity }) => {
    const product = products.get(product_id)
    return {
      key: slot,
      slot,
      capacity,
      name: product?.name,
      photo: product?.photo,
      error: product?.deleted ? 'Produk sudah dihapus.' : undefined,
    }
  })
})

const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')
function notify(message: string, variant: 'success' | 'error' = 'success') {
  toastVariant.value = variant
  toast.value = message
}

const loadProducts = async () => (await fetchPlanogramProducts(clientId.value)).map(toTemplateProduct)

function openUpload(upload: TemplateUpload) {
  uploads.hand(upload)
  void router.push(newLink(type.value ?? NO_MACHINE_TYPE))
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

const worksheetBusy = ref(false)
async function downloadWorksheet(template: PlanogramTemplateSummary) {
  worksheetBusy.value = true
  try {
    // The reference machine may not be the account's any more; the sheet then leaves out what changes.
    const reference = data.value?.machines.find((machine) => machine.code === template.referenceMachine)
    const [full, planogram] = await Promise.all([
      fetchTemplate(template.id, clientId.value),
      reference ? fetchPlanogram(reference.code) : null,
    ])
    await downloadPlanogramWorksheet(full, planogram)
  } catch (err) {
    notify(err instanceof ApiError ? err.message : 'Gagal membuat lembar kerja.', 'error')
  } finally {
    worksheetBusy.value = false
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

// ── Freezing: CS or dev stops changes to a template while a unit is being prepared ──
const canLock = canLockDraft(getSession())
const locking = ref<PlanogramTemplateSummary | null>(null)
const lockBusy = ref(false)
const lockError = ref<string | null>(null)
const lockLabel = (template: PlanogramTemplateSummary | null) => (template?.locked ? 'Buka Pembekuan' : 'Bekukan')

function askLock(template: PlanogramTemplateSummary) {
  lockError.value = null
  locking.value = template
}
async function confirmLock() {
  const template = locking.value
  if (!template) return
  lockBusy.value = true
  lockError.value = null
  try {
    await setTemplateLock(template.id, !template.locked, clientId.value)
    locking.value = null
    notify(template.locked ? 'Pembekuan dibuka.' : 'Template dibekukan.')
    void reload()
  } catch (err) {
    lockError.value = err instanceof ApiError ? err.message : 'Gagal mengubah pembekuan.'
  } finally {
    lockBusy.value = false
  }
}

const canOpenLog = hasAnyPackage(getSession())
const logLink = (template: PlanogramTemplateSummary) => ({
  path: '/log-perubahan',
  query: { entityType: 'planogram_template', search: template.name },
})

// Without the details beside the list: the actions behind a template's ⋮.
const actionTemplate = ref<PlanogramTemplateSummary | null>(null)
const actions = computed((): SheetAction[] => {
  const open = !actionTemplate.value?.locked
  return [
    ...(open ? [{ key: 'edit', label: 'Ubah Template', icon: 'line-pencil' } as const] : []),
    { key: 'download', label: 'Download Excel', icon: 'download' },
    { key: 'worksheet', label: 'Unduh Lembar Kerja (PDF)', icon: 'assignment' },
    ...(canOpenLog ? [{ key: 'log', label: 'Log Perubahan', icon: 'history' } as const] : []),
    ...(canLock ? [{ key: 'lock', label: lockLabel(actionTemplate.value), icon: 'clock' } as const] : []),
    ...(open ? [{ key: 'delete', label: 'Hapus Template', icon: 'line-trash', danger: true } as const] : []),
  ]
})
function runAction(key: string) {
  const template = actionTemplate.value
  if (!template) return
  if (key === 'edit') void router.push(editorLink(template.id))
  else if (key === 'download') void download(template)
  else if (key === 'worksheet') void downloadWorksheet(template)
  else if (key === 'log') void router.push(logLink(template))
  else if (key === 'lock') askLock(template)
  else askDelete(template)
}

const newLinkClass =
  'inline-flex items-center justify-center rounded-xl bg-action px-5 py-[11px] text-sm font-bold whitespace-nowrap text-white shadow-primary transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover max-lg:min-h-11'
const actionLinkClass =
  'inline-flex items-center rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink shadow-hairline hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover'

// A type that isn't there any more, such as after its last template was deleted, goes back to the types.
watch([groups, type], () => {
  if (type.value && data.value && !groups.value.some((group) => group.type === type.value)) void router.replace(listLink())
})
</script>

<template>
  <DashboardLayout title="Draft Planogram">
    <template #header><PageHeader title="Draft Planogram" /></template>

    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div v-if="type" class="flex min-w-0 flex-col">
        <RouterLink :to="listLink()" class="inline-flex min-h-11 items-center self-start text-sm font-semibold text-action-hover hover:underline">
          ← Semua tipe mesin
        </RouterLink>
        <h2 class="text-lg font-bold text-ink-black">{{ machineTypeLabel(type) }}</h2>
      </div>
      <p v-else class="max-w-2xl text-sm text-ink">
        Susun rak sebagai template, lalu terapkan ke mesin dari halaman Planogram mesin itu. Pilih tipe mesinnya dulu.
      </p>
      <div v-if="type" class="flex shrink-0 gap-3 max-md:*:flex-1" data-tour="page-action">
        <TemplateExcelUpload :load-products="loadProducts" @upload="openUpload" @error="notify($event, 'error')" />
        <RouterLink :to="newLink(type)" :class="newLinkClass">Template Baru</RouterLink>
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
        v-else-if="!groups.length"
        title="Belum ada mesin dan template"
        description="Template biasanya dimulai dari susunan slot sebuah mesin, tapi bisa juga dari rak kosong."
      >
        <RouterLink :to="newLink(NO_MACHINE_TYPE)" class="mt-4" :class="newLinkClass">Template Baru</RouterLink>
      </StatePanel>
      <ul
        v-else-if="!type"
        aria-label="Tipe mesin"
        class="grid grid-cols-2 gap-3 font-inter md:grid-cols-3 md:gap-4 xl:grid-cols-4 2xl:grid-cols-5"
      >
        <li v-for="group in groups" :key="group.type">
          <RouterLink
            :to="group.templates.length ? listLink(group.type) : newLink(group.type)"
            class="flex h-full flex-col items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-center shadow-card transition-colors hover:border-action focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
          >
            <img :src="machineTypeImage(group.type)" alt="" class="h-32 w-full object-contain md:h-40" />
            <span>
              <span class="block font-bold break-words text-ink-black">{{ machineTypeLabel(group.type) }}</span>
              <span class="mt-0.5 block text-sm text-ink">{{ group.machines }} mesin</span>
              <span class="mt-0.5 block text-sm" :class="group.templates.length ? 'text-ink' : 'font-semibold text-action-hover'">
                {{ group.templates.length ? `${group.templates.length} template` : 'Buat template' }}
              </span>
            </span>
          </RouterLink>
        </li>
      </ul>

      <div v-else class="grid items-start gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
        <ul
          aria-label="Template planogram"
          class="divide-y divide-line overflow-clip rounded-2xl border border-line bg-surface font-inter shadow-card"
        >
          <li
            v-for="template in templates"
            :key="template.id"
            class="flex items-center gap-2"
            :class="isWide ? template.id === shown?.id && 'bg-selected-bg' : 'pr-1'"
          >
            <RouterLink
              :to="isWide ? listLink(type, template.id) : editorLink(template.id)"
              :replace="isWide"
              :aria-current="isWide && template.id === shown?.id ? 'true' : undefined"
              class="min-w-0 flex-1 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover"
            >
              <span class="block text-sm font-semibold break-words text-ink-black">{{ template.name }}</span>
              <span class="mt-0.5 block text-xs text-ink">
                {{ template.slotCount }} slot · v{{ template.version }} · {{ formatWibDateTime(template.updatedAt) }}
              </span>
              <span v-if="template.locked" class="mt-1 inline-flex rounded-lg bg-info-bg px-2 py-0.5 text-xs font-bold text-info-text">Dibekukan</span>
              <span v-if="template.referenceMachine" class="block text-xs text-ink">Acuan {{ template.referenceMachine }}</span>
            </RouterLink>
            <IconButton
              v-if="!isWide"
              :label="`Aksi untuk ${template.name}`"
              aria-haspopup="dialog"
              class="size-11 shrink-0"
              @click="actionTemplate = template"
            />
          </li>
        </ul>

        <section
          v-if="isWide && shown"
          class="rounded-2xl border border-line bg-surface p-4 font-inter shadow-card"
          :aria-label="`Susunan ${shown.name}`"
        >
          <div class="mb-4 flex flex-wrap items-center gap-2">
            <h3 class="mr-auto min-w-0 text-base font-bold break-words text-ink-black">{{ shown.name }}</h3>
            <AppButton v-if="!shown.locked" @click="askDelete(shown)">Hapus</AppButton>
            <AppButton v-if="canLock" @click="askLock(shown)">{{ lockLabel(shown) }}</AppButton>
            <RouterLink v-if="canOpenLog" :to="logLink(shown)" :class="actionLinkClass">Log</RouterLink>
            <AppButton :disabled="downloadingId === shown.id" @click="download(shown)">Download Excel</AppButton>
            <AppButton :disabled="worksheetBusy" @click="downloadWorksheet(shown)">Lembar Kerja PDF</AppButton>
            <RouterLink v-if="!shown.locked" :to="editorLink(shown.id)" :class="actionLinkClass">Ubah</RouterLink>
          </div>
          <p v-if="shown.locked" class="mb-4 rounded-lg bg-info-bg p-3 text-sm text-info-text">
            Template ini dibekukan oleh tim Smartven, jadi tidak bisa diubah atau dihapus. Hubungi CS untuk membukanya.
          </p>
          <StatePanel
            v-if="detailError"
            variant="error"
            title="Susunan slot tidak bisa dimuat"
            :description="detailError"
            @retry="reloadDetail"
          />
          <SlotRack v-else-if="detail" :tiles="tiles" :machine-type="detail.machineType" locked />
          <div v-else class="h-96 animate-pulse rounded-xl bg-surface-muted" role="status" aria-label="Memuat susunan slot" />
        </section>
      </div>
    </div>

    <ActionSheet
      :open="actionTemplate !== null"
      :title="actionTemplate?.name ?? ''"
      :actions="actions"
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
    <ConfirmDialog
      :open="locking !== null"
      :title="locking?.locked ? 'Buka Pembekuan?' : 'Bekukan Template?'"
      :message="
        locking?.locked
          ? `Template “${locking.name}” bisa diubah dan dihapus lagi oleh client.`
          : `Template “${locking?.name ?? ''}” tidak bisa diubah atau dihapus sampai dibuka lagi. Template tetap bisa diterapkan ke mesin.`
      "
      :confirm-label="lockLabel(locking)"
      :busy="lockBusy"
      :error="lockError"
      @confirm="confirmLock"
      @close="locking = null"
    />
    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
