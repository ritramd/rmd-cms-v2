<script setup lang="ts">
// Member cards (v1 pages/membership table): NFC, name, limit, remaining, created, and edit / deactivate.
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import type { Member } from '@/types/membership'
import { memberCard } from '@/utils/membership'
import { formatWibDateTime } from '@/utils/format'

defineProps<{
  rows: Member[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{
  retry: []
  edit: [member: Member]
  deactivate: [member: Member]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const actionClass =
  'flex size-8 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover'
const readOnly = useReadOnly()
const columnCount = computed(() => (readOnly.value ? 6 : 7))
</script>

<template>
  <section class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[820px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Nomor NFC</th>
            <th scope="col" :class="thClass">Nama</th>
            <th scope="col" :class="thClass" class="text-center">Limit</th>
            <th scope="col" :class="thClass" class="text-center">Sisa</th>
            <th scope="col" :class="thClass">Dibuat</th>
            <th v-if="!readOnly" scope="col" :class="thClass" class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <TableSkeletonRows v-if="loading" :columns="columnCount" />
          <tr v-else-if="error">
            <td :colspan="columnCount" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in rows"
            v-else
            :key="row.id"
            class="border-t border-line transition-colors first:border-t-0 hover:bg-canvas"
            :class="memberCard(row.nomor_nfc).deactivatedAt ? 'text-ink' : 'text-ink'"
          >
            <td :class="tdClass" class="text-ink">{{ firstIndex + i }}</td>
            <td :class="tdClass" class="whitespace-nowrap">
              <span class="font-mono font-semibold" :class="!memberCard(row.nomor_nfc).deactivatedAt && 'text-ink-black'">
                {{ memberCard(row.nomor_nfc).number }}
              </span>
              <span
                v-if="memberCard(row.nomor_nfc).deactivatedAt"
                class="ml-2 rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-bold text-ink"
              >
                Nonaktif
              </span>
            </td>
            <td :class="tdClass" class="min-w-40">
              {{ row.nama || '-' }}
              <span v-if="row.nik" class="block text-xs text-ink">NIK {{ row.nik }}</span>
            </td>
            <td :class="tdClass" class="text-center">{{ row.limit ?? '-' }}</td>
            <td :class="tdClass" class="text-center">{{ row.sisa ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatWibDateTime(row.created_at) }}</td>
            <td v-if="!readOnly" :class="tdClass">
              <span v-if="!memberCard(row.nomor_nfc).deactivatedAt" class="flex justify-end gap-1">
                <button
                  type="button"
                  :class="actionClass"
                  class="text-ink hover:bg-surface-muted hover:text-action-hover"
                  :aria-label="`Edit ${row.nomor_nfc}`"
                  @click="$emit('edit', row)"
                >
                  <AppIcon name="line-pencil" class="size-4" />
                </button>
                <button
                  type="button"
                  :class="actionClass"
                  class="text-critical-text hover:bg-critical-bg"
                  :aria-label="`Nonaktifkan ${row.nomor_nfc}`"
                  @click="$emit('deactivate', row)"
                >
                  <AppIcon name="line-trash" class="size-4" />
                </button>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="rows.length"
      :total="total"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
