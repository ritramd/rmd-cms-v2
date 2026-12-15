<script setup lang="ts">
// Figma: Manage VM flashsale table (1097:32933), selected state with the "N Selected" bar (1097:38746).
// One row per campaign. The status switch isn't in Figma: it keeps v1's on/off, for the whole campaign.
// On phones the same rows as cards (1097:71544).
import { computed } from 'vue'
import EditButton from '@/components/products/EditButton.vue'
import ProductPagination from '@/components/products/ProductPagination.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import type { FlashsaleCampaign } from '@/types/flashsale'
import FlashsaleCampaignCards from './FlashsaleCampaignCards.vue'

const props = defineProps<{
  campaigns: FlashsaleCampaign[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  /** A search is applied, so "no rows" means no match. */
  filtered?: boolean
  /** Campaigns whose status change is in flight. */
  statusBusyIds?: number[]
  /** Phones: cards are being picked. */
  selecting?: boolean
}>()

const { isMobile } = useBreakpoint()
const readOnly = useReadOnly()
const emptyText = computed(() =>
  props.filtered ? 'Tidak ada flashsale yang cocok dengan pencarian.' : 'Belum ada flashsale di mesin ini.',
)

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
const selectedIds = defineModel<number[]>('selectedIds', { required: true })

const emit = defineEmits<{
  retry: []
  addItem: [campaign: FlashsaleCampaign]
  edit: [campaign: FlashsaleCampaign]
  toggleStatus: [campaign: FlashsaleCampaign, active: boolean]
  delete: [ids: number[]]
}>()

const COLUMNS = [
  { label: '', class: 'w-14 pl-8' },
  { label: 'No', class: 'w-14' },
  { label: 'Flashsale Name', class: '' },
  { label: 'Days Applied', class: 'w-[15%]' },
  { label: 'Start Date', class: 'w-32' },
  { label: 'End Date', class: 'w-32' },
  { label: 'Start Time', class: 'w-28' },
  { label: 'End Time', class: 'w-28' },
  { label: 'Discount Value', class: 'w-28' },
  { label: 'Status', class: 'w-36' },
  { label: 'Action', class: 'w-44 pr-8 text-right' },
]

const pageSizes = [10, 25, 50, 100]
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)
const summary = computed(() => {
  const count = props.campaigns.length
  if (!count) return ''
  return `Showing ${firstIndex.value} to ${firstIndex.value + count - 1} of ${props.total} entries`
})

const allSelected = computed(
  () => props.campaigns.length > 0 && props.campaigns.every((c) => selectedIds.value.includes(c.id)),
)
const someSelected = computed(() => !allSelected.value && props.campaigns.some((c) => selectedIds.value.includes(c.id)))

function toggleAll(checked: boolean) {
  const ids = props.campaigns.map((c) => c.id)
  selectedIds.value = checked
    ? Array.from(new Set([...selectedIds.value, ...ids]))
    : selectedIds.value.filter((id) => !ids.includes(id))
}

function toggleOne(id: number, checked: boolean) {
  selectedIds.value = checked ? [...selectedIds.value, id] : selectedIds.value.filter((x) => x !== id)
}

/** "Rabu, 1 April 2026" (Figma), from "YYYY-MM-DD" read as a calendar date. */
function longDate(value: string): string {
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m || !d) return value || '-'
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}
</script>

<template>
  <FlashsaleCampaignCards
    v-if="isMobile"
    v-model:page="page"
    v-model:page-size="pageSize"
    v-model:selected-ids="selectedIds"
    :campaigns="campaigns"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    :status-busy-ids="statusBusyIds"
    :selecting="selecting"
    @retry="emit('retry')"
    @add-item="emit('addItem', $event)"
    @edit="emit('edit', $event)"
    @toggle-status="(campaign, active) => emit('toggleStatus', campaign, active)"
  />
  <div v-else class="flex flex-col gap-3 font-inter">
    <!-- N Selected (1097:38868) -->
    <div
      v-if="selectedIds.length && !readOnly"
      class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#4b5563] px-6 py-3.5 text-white shadow-card"
    >
      <p class="text-xl font-semibold">{{ selectedIds.length }} Selected</p>
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-navy transition-colors hover:bg-surface-muted"
          @click="selectedIds = []"
        >
          Cancel
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#ef4444] px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-600"
          @click="emit('delete', [...selectedIds])"
        >
          <AppIcon name="line-trash" class="size-4" />
          Delete
        </button>
      </div>
    </div>

    <section class="overflow-clip rounded-3xl border border-line bg-surface shadow-[0_2px_4px_rgb(0_0_0/0.02),0_1px_2px_rgb(0_0_0/0.03)]">
      <!-- Table utility row (1097:22384) -->
      <div class="flex flex-wrap items-center gap-4 border-b border-surface-muted px-4 md:px-8 py-6">
        <label class="flex items-center gap-4 text-sm text-ink-soft">
          Show
          <span class="relative">
            <select
              v-model.number="pageSize"
              class="h-[30px] min-w-11 cursor-pointer appearance-none rounded-lg border border-line bg-surface-muted pr-5 pl-[5px] text-sm text-ink-navy"
            >
              <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
            </select>
            <AppIcon name="line-chevron-down" class="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2" />
          </span>
          entries
        </label>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[1280px] text-left">
          <thead class="bg-surface-muted/50">
            <tr class="border-b border-line">
              <th
                v-for="(col, i) in COLUMNS"
                :key="i"
                scope="col"
                class="px-4 py-5 text-[11px] font-semibold tracking-[0.6px] whitespace-nowrap text-ink-subtle uppercase"
                :class="col.class"
              >
                <template v-if="i === 0 && readOnly" />
                <AppCheckbox
                  v-else-if="i === 0"
                  label="Pilih semua flashsale di halaman ini"
                  :model-value="allSelected"
                  :indeterminate="someSelected"
                  :disabled="loading || !!error || !campaigns.length"
                  @update:model-value="toggleAll"
                />
                <template v-else>{{ col.label }}</template>
              </th>
            </tr>
          </thead>
          <tbody :aria-busy="loading" class="text-sm">
            <TableSkeletonRows v-if="loading" :columns="COLUMNS.length" />
            <tr v-else-if="error">
              <td :colspan="COLUMNS.length" class="py-16 text-center text-sm text-danger-strong" role="alert">
                {{ error }}
                <button type="button" class="ml-2 font-medium text-link hover:underline" @click="emit('retry')">Coba lagi</button>
              </td>
            </tr>
            <tr v-else-if="!campaigns.length">
              <td :colspan="COLUMNS.length" class="py-16 text-center text-sm text-ink-soft">
                {{ emptyText }}
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="(campaign, idx) in campaigns"
                :key="campaign.id"
                class="border-t border-surface-muted align-top transition-colors first:border-t-0 hover:bg-surface-muted/30"
                :class="selectedIds.includes(campaign.id) ? 'bg-primary-soft/30' : ''"
              >
                <td class="py-5 pr-4 pl-8">
                  <AppCheckbox
                    v-if="!readOnly"
                    :label="`Pilih flashsale ${campaign.name}`"
                    :model-value="selectedIds.includes(campaign.id)"
                    @update:model-value="toggleOne(campaign.id, $event)"
                  />
                </td>
                <td class="px-4 py-5 text-ink-subtle">{{ firstIndex + idx }}</td>
                <td class="px-4 py-5">
                  <p class="font-semibold text-ink-heading uppercase">{{ campaign.name }}</p>
                  <p class="mt-0.5 text-xs text-ink-subtle">{{ campaign.item_count }} item</p>
                </td>
                <td class="px-4 py-5 text-ink-gray">{{ campaign.days.join(', ') || '-' }}</td>
                <td class="px-4 py-5 text-ink-gray">{{ longDate(campaign.start_date) }}</td>
                <td class="px-4 py-5 text-ink-gray">{{ longDate(campaign.end_date) }}</td>
                <td class="px-4 py-5 whitespace-nowrap text-ink-gray">{{ campaign.start_hour }} WIB</td>
                <td class="px-4 py-5 whitespace-nowrap text-ink-gray">{{ campaign.end_hour }} WIB</td>
                <td class="px-4 py-5 text-ink-gray">{{ campaign.amount }}%</td>
                <td class="px-4 py-5">
                  <span class="inline-flex items-center gap-2">
                    <AppSwitch
                      :model-value="campaign.status === 'scheduled'"
                      :label="`Status flashsale ${campaign.name}`"
                      :disabled="readOnly || statusBusyIds?.includes(campaign.id)"
                      @update:model-value="emit('toggleStatus', campaign, $event)"
                    />
                    <span :class="campaign.status === 'scheduled' ? 'text-ink' : 'text-ink-placeholder'">
                      {{ campaign.status === 'scheduled' ? 'Aktif' : 'Non Aktif' }}
                    </span>
                  </span>
                </td>
                <td class="py-4 pr-8 pl-4">
                  <div class="flex items-center justify-end gap-3.5">
                    <button
                      type="button"
                      class="cursor-pointer text-sm font-medium whitespace-nowrap text-brand hover:underline"
                      @click="emit('addItem', campaign)"
                    >
                      {{ readOnly ? 'Lihat Item' : 'Add Item' }}
                    </button>
                    <EditButton v-if="!readOnly" :label="`Ubah ${campaign.name}`" @click="emit('edit', campaign)" />
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Footer pagination (1097:22416) -->
      <div class="flex flex-wrap items-center justify-between gap-4 bg-surface-muted/20 px-4 md:px-8 py-6">
        <p class="text-xs text-ink-soft">{{ loading || error ? '' : summary }}</p>
        <ProductPagination v-if="!loading && !error && totalPages > 1" v-model:page="page" :total-pages="totalPages" />
      </div>
    </section>
  </div>
</template>
