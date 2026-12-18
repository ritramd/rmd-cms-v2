<script setup lang="ts">
// Machines with subscription end and owner (v1 pages/subscription-management table). Paging is local: the
// endpoint returns every machine at once. Below lg (phones, tablets) one card per machine.
import { computed, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { MachineSubscriptionStatus, SubscriptionMachine } from '@/types/admin'
import {
  MACHINE_SUBSCRIPTION_LABELS,
  machineSubscriptionRemaining,
  machineSubscriptionStatus,
} from '@/utils/machineSubscription'

const props = defineProps<{
  machines: SubscriptionMachine[]
  ownerNames: Map<number, string>
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{
  retry: []
  edit: [machine: SubscriptionMachine]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const totalPages = computed(() => Math.max(1, Math.ceil(props.machines.length / pageSize.value)))
// Fewer rows than before (one was moved or removed): don't stay on a page that is gone.
watch(totalPages, (last) => {
  if (props.machines.length && page.value > last) page.value = last
})
const visible = computed(() => props.machines.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))

const { isDesktop } = useBreakpoint()

const PILL: Record<MachineSubscriptionStatus, string> = {
  active: 'bg-online-bg text-online-text',
  soon_to_expire: 'bg-warning-bg text-warning-text',
  expired: 'bg-critical-bg text-critical-text',
}

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 6
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="visible"
    :item-key="(m) => m.id"
    label="Langganan mesin"
    :total="machines.length"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: m }">
      <button
        type="button"
        class="flex w-full items-start gap-3 p-4 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover"
        :aria-label="`Ubah langganan ${m.code}`"
        @click="$emit('edit', m)"
      >
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-2">
            <span class="rounded-lg border border-selected-text/20 bg-selected-bg px-2.5 py-0.5 font-mono text-xs font-bold text-action-hover">{{ m.code }}</span>
            <span :class="[pillClass, PILL[machineSubscriptionStatus(m.subscription_end_date)]]">
              {{ MACHINE_SUBSCRIPTION_LABELS[machineSubscriptionStatus(m.subscription_end_date)] }}
            </span>
          </span>
          <span class="mt-1.5 block font-bold break-words text-ink-black">{{ m.name }}</span>
          <span class="mt-0.5 block text-xs">
            <span v-if="m.parent_id" class="text-ink">Owner: <span class="font-semibold text-ink-black">{{ ownerNames.get(m.parent_id) ?? `User #${m.parent_id}` }}</span></span>
            <span v-else class="font-semibold text-warning-text">Tanpa owner</span>
          </span>
          <span class="mt-0.5 block text-xs text-ink">
            Berakhir {{ m.subscription_end_date?.slice(0, 10) ?? '-' }} · {{ machineSubscriptionRemaining(m.subscription_end_date) }}
          </span>
        </span>
        <span class="flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-action-hover">
          Ubah <AppIcon name="line-chevron-right" class="size-4" />
        </span>
      </button>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[900px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">Mesin</th>
            <th scope="col" :class="thClass">Owner</th>
            <th scope="col" :class="thClass">Berakhir</th>
            <th scope="col" :class="thClass">Sisa Waktu</th>
            <th scope="col" :class="thClass">Status</th>
            <th scope="col" :class="thClass" class="text-right">Aksi</th>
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
          <tr v-else-if="!machines.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="m in visible"
            v-else
            :key="m.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="min-w-56">
              <span class="font-semibold text-ink-black">{{ m.code }}</span>
              <span class="block text-xs text-ink">{{ m.name }}</span>
            </td>
            <td :class="tdClass">
              <span v-if="m.parent_id">{{ ownerNames.get(m.parent_id) ?? `User #${m.parent_id}` }}</span>
              <span v-else class="font-semibold text-warning-text">Tanpa owner</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ m.subscription_end_date?.slice(0, 10) ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap text-ink">{{ machineSubscriptionRemaining(m.subscription_end_date) }}</td>
            <td :class="tdClass">
              <span :class="[pillClass, PILL[machineSubscriptionStatus(m.subscription_end_date)]]">
                {{ MACHINE_SUBSCRIPTION_LABELS[machineSubscriptionStatus(m.subscription_end_date)] }}
              </span>
            </td>
            <td :class="tdClass" class="text-right">
              <button type="button" class="text-sm font-medium text-action-hover hover:underline" @click="$emit('edit', m)">Ubah</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="visible.length"
      :total="machines.length"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
