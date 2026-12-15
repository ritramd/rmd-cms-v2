<script setup lang="ts">
// Figma mobile: a machine's campaigns (1097:71544). Phones only, rendered by FlashsaleCampaignTable. The status is
// the app's own Aktif / Non Aktif, with the table's switch; Figma's Terjadwal and Berakhir don't exist in the data.
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import type { FlashsaleCampaign } from '@/types/flashsale'
import { formatDateRange } from '@/utils/format'

defineProps<{
  campaigns: FlashsaleCampaign[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
  statusBusyIds?: number[]
  /** Cards show checkboxes, and tapping one picks it. */
  selecting?: boolean
}>()

defineEmits<{
  retry: []
  addItem: [campaign: FlashsaleCampaign]
  edit: [campaign: FlashsaleCampaign]
  toggleStatus: [campaign: FlashsaleCampaign, active: boolean]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
const selectedIds = defineModel<number[]>('selectedIds', { required: true })

function toggle(id: number, on: boolean) {
  selectedIds.value = on ? [...selectedIds.value, id] : selectedIds.value.filter((x) => x !== id)
}

const readOnly = useReadOnly()
const isActive = (campaign: FlashsaleCampaign) => campaign.status === 'scheduled'
const dayText = (days: string[]) => (days.length === 7 ? 'Setiap hari' : days.join(', ') || '-')

const buttonClass =
  'flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-surface-muted text-sm font-semibold text-ink-black focus-visible:outline-2 focus-visible:outline-action-hover'
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !campaigns.length" class="flex flex-col gap-3" aria-busy="true">
      <div v-for="i in 3" :key="i" class="h-44 animate-pulse rounded-2xl bg-surface shadow-card" />
    </div>
    <p v-else-if="!campaigns.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ emptyText }}
    </p>
    <template v-else>
      <ul aria-label="Daftar flashsale" class="flex flex-col gap-3" :aria-busy="loading">
        <li v-for="campaign in campaigns" :key="campaign.id" class="rounded-2xl bg-surface p-4 shadow-card" :class="selecting && selectedIds.includes(campaign.id) && 'row-selected'">
          <component :is="selecting ? 'label' : 'div'" class="flex gap-3" :class="selecting && 'cursor-pointer'">
            <AppCheckbox
              v-if="selecting"
              :model-value="selectedIds.includes(campaign.id)"
              :label="`Pilih flashsale ${campaign.name}`"
              class="mt-1"
              @update:model-value="toggle(campaign.id, $event)"
            />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 text-xs font-bold">
                <span
                  class="flex items-center gap-1.5 rounded-full px-2.5 py-1"
                  :class="isActive(campaign) ? 'bg-online-bg text-online-text' : 'bg-neutral-bg text-neutral-text'"
                >
                  <span class="size-1.5 rounded-full" :class="isActive(campaign) ? 'mark-online' : 'mark-neutral'" />
                  {{ isActive(campaign) ? 'Aktif' : 'Non Aktif' }}
                </span>
                <span class="text-ink-black">Diskon {{ campaign.amount }}%</span>
                <AppSwitch
                  v-if="!selecting && !readOnly"
                  class="ml-auto"
                  :model-value="isActive(campaign)"
                  :label="`Status flashsale ${campaign.name}`"
                  :disabled="statusBusyIds?.includes(campaign.id)"
                  @update:model-value="$emit('toggleStatus', campaign, $event)"
                />
              </div>
              <p class="mt-2 text-base font-bold break-words text-ink-black">{{ campaign.name }}</p>
              <p class="mt-1 text-sm text-ink">{{ formatDateRange(campaign.start_date, campaign.end_date) }}</p>
              <p class="text-sm text-ink">{{ campaign.start_hour }}–{{ campaign.end_hour }} WIB</p>
              <p class="mt-1 text-xs font-medium text-ink">{{ dayText(campaign.days) }} · {{ campaign.item_count }} item</p>
            </div>
          </component>
          <div v-if="!selecting" class="mt-3 flex gap-3 border-t border-line pt-3">
            <button
              type="button"
              aria-haspopup="dialog"
              :aria-label="`${readOnly ? 'Lihat' : 'Tambah'} Item ${campaign.name}`"
              :class="buttonClass"
              @click="$emit('addItem', campaign)"
            >
              <AppIcon name="package" class="size-[18px] shrink-0" />
              {{ readOnly ? 'Lihat Item' : 'Tambah Item' }}
            </button>
            <button
              v-if="!readOnly"
              type="button"
              aria-haspopup="dialog"
              :aria-label="`Edit ${campaign.name}`"
              :class="buttonClass"
              @click="$emit('edit', campaign)"
            >
              <AppIcon name="line-pencil" class="size-[18px] shrink-0" />
              Edit
            </button>
          </div>
        </li>
      </ul>
      <EntriesMore
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="campaigns.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>
  </div>
</template>
