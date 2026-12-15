<script setup lang="ts">
// Figma mobile: a machine's expiring products (1097:72109). Figma edits a price here; the app has a discount per
// day before expiry, so the pencil opens that sheet.
import { computed, ref } from 'vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import type { AlmostExpiredItem } from '@/types/almostExpired'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  items: AlmostExpiredItem[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
  /** Row ids whose status change is in flight. */
  statusBusyIds?: number[]
  /** Cards show checkboxes, and tapping one picks it. */
  selecting?: boolean
}>()

defineEmits<{
  retry: []
  edit: [item: AlmostExpiredItem]
  toggleStatus: [item: AlmostExpiredItem, active: boolean]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
const selectedIds = defineModel<number[]>('selectedIds', { required: true })

const readOnly = useReadOnly()
const picked = computed(() => props.items.filter((item) => selectedIds.value.includes(item.id)).length)

function toggle(id: number, on: boolean) {
  selectedIds.value = on ? [...selectedIds.value, id] : selectedIds.value.filter((x) => x !== id)
}

const brokenPhotos = ref(new Set<string>())
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !items.length" class="divide-y divide-line rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 5" :key="i" class="p-4"><div class="h-16 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!items.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ emptyText }}
    </p>
    <template v-else>
      <label v-if="selecting" class="flex min-h-11 cursor-pointer items-center gap-3 px-4 text-sm font-semibold text-ink-black">
        <AppCheckbox
          label="Pilih semua"
          :model-value="picked === items.length"
          :indeterminate="picked > 0 && picked < items.length"
          @update:model-value="selectedIds = $event ? items.map((item) => item.id) : []"
        />
        Pilih semua
      </label>
      <ul
        aria-label="Produk hampir kedaluwarsa"
        class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card"
        :aria-busy="loading"
      >
        <li v-for="item in items" :key="item.id" :class="selecting && selectedIds.includes(item.id) && 'row-selected'">
          <component
            :is="selecting ? 'label' : 'div'"
            class="flex items-center gap-3 px-4 py-3"
            :class="selecting && 'cursor-pointer'"
          >
            <AppCheckbox
              v-if="selecting"
              :model-value="selectedIds.includes(item.id)"
              :label="`Pilih item ${item.name}`"
              @update:model-value="toggle(item.id, $event)"
            />
            <span class="flex size-12 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface-muted p-1">
              <img
                v-if="item.photo && !brokenPhotos.has(item.photo)"
                :src="item.photo"
                alt=""
                class="size-full object-contain"
                loading="lazy"
                @error="item.photo && brokenPhotos.add(item.photo)"
              />
              <AppIcon v-else name="package" class="size-5 text-ink" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="line-clamp-2 text-sm font-bold break-words text-ink-black">{{ item.name }}</p>
              <p class="mt-0.5 text-xs font-medium text-warning-text">Masa kedaluwarsa {{ item.expiredDays }} hari</p>
              <p class="mt-0.5 text-sm font-semibold text-ink-black">{{ formatRupiah(item.price) }}</p>
            </div>
            <template v-if="!selecting">
              <span class="flex shrink-0 flex-col items-center gap-1 text-[11px] text-ink">
                <AppSwitch
                  v-if="!readOnly"
                  :model-value="item.status"
                  :label="`Status diskon ${item.name}`"
                  :disabled="statusBusyIds?.includes(item.id)"
                  @update:model-value="$emit('toggleStatus', item, $event)"
                />
                {{ item.status ? 'Aktif' : 'Non Aktif' }}
              </span>
              <!-- Off while reloading: the form would fill from the old data, and saving it would undo the last save. -->
              <button
                v-if="!readOnly"
                type="button"
                aria-haspopup="dialog"
                :disabled="loading"
                :aria-label="`Atur diskon ${item.name}`"
                class="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover disabled:opacity-40"
                @click="$emit('edit', item)"
              >
                <AppIcon name="line-pencil" class="size-5" />
              </button>
            </template>
          </component>
        </li>
      </ul>
      <EntriesMore
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="items.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>
  </div>
</template>
