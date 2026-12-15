<script setup lang="ts">
// Replaces a machine's planogram with a template: pick one, look at what changes, confirm
// (v1 components/kelola-vending/modal/apply-template.vue). Not in Figma. Mount it only while open.
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { fieldLabelClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { useQueryData } from '@/composables/useQueryData'
import { ApiError } from '@/services/api'
import { applyTemplate, fetchTemplate, fetchTemplates, previewTemplate } from '@/services/planogramTemplate'
import type { PlanogramItem, PlanogramProductOption } from '@/types/planogram'
import type { SlotDiff, SlotDiffStatus, TemplateApplyResult } from '@/types/planogramTemplate'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  machine: string
  /** The machine's client: only its templates fit. */
  clientId: number | null
  /** The machine's planogram and the client's catalogue, for product names. */
  items: PlanogramItem[]
  products: PlanogramProductOption[]
}>()

const emit = defineEmits<{
  close: []
  applied: [result: TemplateApplyResult]
}>()

const STATUS: Record<SlotDiffStatus, { label: string; pill: string }> = {
  changed: { label: 'Berubah', pill: 'bg-warning-soft text-warning-strong' },
  added: { label: 'Ditambah', pill: 'bg-success-soft text-success-strong' },
  removed: { label: 'Dihapus', pill: 'bg-danger-soft text-danger-strong' },
  same: { label: 'Sama', pill: 'bg-surface-hover text-ink' },
}

const {
  data: templates,
  loading: loadingTemplates,
  error: templatesError,
  reload: reloadTemplates,
} = useQueryData(() => props.clientId, fetchTemplates, 'Gagal memuat template.')

const selectedId = ref<number | null>(null)
const {
  data: comparison,
  loading: comparing,
  error: compareError,
  reload: compareAgain,
} = useQueryData(
  () => selectedId.value,
  async (id) => {
    if (id === null) return null
    const [template, diff] = await Promise.all([
      fetchTemplate(id, props.clientId),
      previewTemplate(id, props.machine, props.clientId),
    ])
    return { template, diff }
  },
  'Gagal membandingkan template dengan mesin.',
)
const diff = computed(() => comparison.value?.diff ?? null)

const names = computed(() => {
  const map = new Map<number, string>()
  for (const p of comparison.value?.template.products ?? []) map.set(p.id, p.name)
  for (const item of props.items) if (item.product) map.set(item.product_id, item.product)
  for (const p of props.products) map.set(p.id, p.display_name || p.name)
  return map
})
const nameOf = (id?: number) => names.value.get(Number(id)) ?? `Produk #${id}`

// Hidden rows are leftovers the planogram never shows, so they are only counted.
const changes = computed(() => diff.value?.slots.filter((s) => s.status !== 'same' && !s.hidden) ?? [])
const hiddenCount = computed(() => diff.value?.slots.filter((s) => s.hidden).length ?? 0)
const slotsOf = (status: SlotDiffStatus) => changes.value.filter((s) => s.status === status).map((s) => s.slot)
const added = computed(() => slotsOf('added'))
const removed = computed(() => slotsOf('removed'))
const invalidSlots = computed(() => diff.value?.invalidSlots ?? [])
/** Slots come or go, which gets a check of its own (v1's second confirmation). */
const slotsDiffer = computed(() =>
  Boolean(diff.value && (diff.value.slotCountChanged || added.value.length || removed.value.length)),
)

const facts = computed(() =>
  diff.value
    ? [
        { label: 'Slot mesin', value: diff.value.machineSlotCount, pill: STATUS.same.pill },
        { label: 'Slot template', value: diff.value.templateSlotCount, pill: STATUS.same.pill },
        { label: STATUS.changed.label, value: slotsOf('changed').length, pill: STATUS.changed.pill },
        { label: STATUS.added.label, value: added.value.length, pill: STATUS.added.pill },
        { label: STATUS.removed.label, value: removed.value.length, pill: STATUS.removed.pill },
        { label: STATUS.same.label, value: diff.value.summary.same, pill: STATUS.same.pill },
      ]
    : [],
)

function describe({ status, changes, before, after }: SlotDiff): string {
  if (status === 'added') return `${nameOf(after?.product_id)} · Kapasitas ${after?.capacity}`
  if (status === 'removed') return `${nameOf(before?.product_id)} dihapus dari mesin`
  return changes
    .map((field) => {
      if (field === 'product_id') return `${nameOf(before?.product_id)} → ${nameOf(after?.product_id)}`
      if (field === 'capacity') return `Kapasitas ${before?.capacity} → ${after?.capacity}`
      return `Harga promo ${formatRupiah(before?.promo_price)} → ${formatRupiah(after?.promo_price)}`
    })
    .join(' · ')
}

const confirming = ref(false)
const understood = ref(false)
const busy = ref(false)
const applyError = ref<string | null>(null)

watch(selectedId, () => {
  confirming.value = false
  applyError.value = null
})

function toConfirm() {
  applyError.value = null
  understood.value = false
  confirming.value = true
}

async function apply() {
  if (!comparison.value || busy.value) return
  busy.value = true
  try {
    const { template, diff } = comparison.value
    emit('applied', await applyTemplate(template.id, props.machine, diff.fingerprint, props.clientId))
  } catch (err) {
    applyError.value = err instanceof ApiError ? err.message : 'Gagal menerapkan template.'
    // The machine or the template may have changed: back to the comparison, as the API sees it now.
    confirming.value = false
    void compareAgain()
  } finally {
    busy.value = false
  }
}

const templateListLink = computed(() => ({
  name: 'draft-planogram',
  query: props.clientId ? { clientId: props.clientId } : {},
}))
const linkClass = 'font-semibold text-primary-hover hover:underline'
</script>

<template>
  <AppModal open title="Terapkan Template" width="w-[680px]" :busy="busy" @close="$emit('close')">
    <div class="flex flex-col gap-4 font-inter text-sm text-ink">
      <p v-if="applyError" role="alert" class="rounded-xl bg-danger-soft p-3 font-medium text-danger-strong">
        {{ applyError }}
      </p>

      <template v-if="confirming && comparison && diff">
        <p>
          Seluruh planogram <b class="text-ink-strong">{{ machine }}</b> diganti dengan template
          <b class="break-words text-ink-strong">{{ comparison.template.name }}</b>.
        </p>
        <p class="rounded-xl bg-warning-soft p-3 text-warning-strong">
          <b>Stok semua slot menjadi 0</b> dan baru terisi lagi dari data mesin.
        </p>
        <label
          v-if="slotsDiffer"
          class="flex cursor-pointer items-start gap-3 rounded-xl border border-danger/40 p-3 text-ink-strong"
        >
          <AppCheckbox v-model="understood" label="Saya mengerti susunan slot mesin berubah" class="mt-0.5" />
          <span class="min-w-0">
            Saya mengerti susunan slot mesin berubah dari {{ diff.machineSlotCount }} menjadi
            {{ diff.templateSlotCount }} slot.
            <span v-if="added.length" class="block">Slot ditambahkan: {{ added.join(', ') }}</span>
            <span v-if="removed.length" class="block">Slot dihapus: {{ removed.join(', ') }}</span>
          </span>
        </label>
        <div class="sheet-footer flex justify-end gap-3 border-t border-line-soft pt-4">
          <AppButton :disabled="busy" @click="confirming = false">Kembali</AppButton>
          <AppButton variant="danger" :disabled="busy || (slotsDiffer && !understood)" @click="apply">
            {{ busy ? 'Menerapkan…' : 'Ya, terapkan' }}
          </AppButton>
        </div>
      </template>

      <template v-else>
        <div class="flex flex-col gap-2">
          <label for="apply-template" :class="fieldLabelClass">Template</label>
          <AppSelect
            id="apply-template"
            v-model="selectedId"
            :disabled="loadingTemplates || !templates?.length"
            class="h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink-strong outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option :value="null" disabled>{{ loadingTemplates ? 'Memuat template…' : 'Pilih template' }}</option>
            <option v-for="template in templates" :key="template.id" :value="template.id">
              {{ template.name }} ({{ template.slotCount }} slot)
            </option>
          </AppSelect>
          <p v-if="templatesError" role="alert" class="text-danger-strong">
            {{ templatesError }}
            <button type="button" class="min-h-11 px-2" :class="linkClass" @click="reloadTemplates">Coba lagi</button>
          </p>
          <p v-else-if="templates && !templates.length">
            Belum ada template.
            <RouterLink :to="templateListLink" :class="linkClass">Buat di Draft Planogram</RouterLink>
          </p>
        </div>

        <template v-if="selectedId !== null">
          <div
            v-if="comparing"
            role="status"
            aria-label="Membandingkan template dengan mesin"
            class="h-40 animate-pulse rounded-xl bg-surface-muted"
          />
          <p v-else-if="compareError" role="alert" class="rounded-xl bg-danger-soft p-3 text-danger-strong">
            {{ compareError }}
            <button type="button" class="min-h-11 px-2 font-semibold underline" @click="compareAgain">Coba lagi</button>
          </p>
          <template v-else-if="diff">
            <ul aria-label="Ringkasan" class="flex flex-wrap gap-2 text-xs">
              <li v-for="fact in facts" :key="fact.label" class="rounded-lg px-2.5 py-1" :class="fact.pill">
                {{ fact.label }}: <b>{{ fact.value }}</b>
              </li>
            </ul>
            <p v-if="invalidSlots.length" class="rounded-xl bg-danger-soft p-3 text-danger-strong">
              <b>Template tidak bisa diterapkan.</b>
              Produk di slot {{ invalidSlots.join(', ') }} sudah dihapus dari katalog.
              <RouterLink
                :to="{ ...templateListLink, name: 'draft-planogram-editor', params: { id: selectedId } }"
                class="font-semibold underline"
              >
                Ubah template
              </RouterLink>
            </p>
            <p class="rounded-xl bg-warning-soft p-3 text-warning-strong">
              <b>Stok semua slot menjadi 0</b> setelah template diterapkan, lalu diperbarui dari data mesin.
            </p>
            <ul
              v-if="changes.length"
              aria-label="Perubahan slot"
              class="divide-y divide-line-soft rounded-xl border border-line md:max-h-72 md:overflow-y-auto"
            >
              <li
                v-for="change in changes"
                :key="`${change.status}-${change.slot}-${change.vp_id ?? ''}`"
                class="flex items-start gap-x-3 gap-y-1 px-3 py-2.5 max-md:flex-wrap"
              >
                <span class="w-16 shrink-0 font-semibold text-ink-strong">Slot {{ change.slot }}</span>
                <span class="shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold" :class="STATUS[change.status].pill">
                  {{ STATUS[change.status].label }}
                </span>
                <span class="min-w-0 break-words max-md:basis-full">{{ describe(change) }}</span>
              </li>
            </ul>
            <p v-else>Produk, kapasitas, dan harga promo semua slot sudah sama dengan template.</p>
            <p v-if="hiddenCount" class="text-xs text-ink-muted">
              {{ hiddenCount }} baris lama yang tidak tampil di planogram (produknya sudah dihapus) ikut dibersihkan.
            </p>
          </template>
        </template>

        <div class="sheet-footer flex justify-end gap-3 border-t border-line-soft pt-4">
          <AppButton @click="$emit('close')">Batal</AppButton>
          <AppButton variant="primary" :disabled="!diff || invalidSlots.length > 0" @click="toConfirm">Lanjut</AppButton>
        </div>
      </template>
    </div>
  </AppModal>
</template>
