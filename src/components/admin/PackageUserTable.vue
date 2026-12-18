<script setup lang="ts">
// Users with package, sub roles, parent and subscription end (v1 pages/user-package-management). v1 showed a
// parent/child tree; here sub accounts carry a Parent column. Paging is local.
// Below lg (phones, tablets) one card per user, edit and delete behind ⋮.
import { computed, ref, watch } from 'vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import IconButton from '@/components/ui/IconButton.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { PackageUser } from '@/types/admin'
import type { SheetAction } from '@/types/ui'
import { machineSubscriptionRemaining } from '@/utils/machineSubscription'
import { parseSubRoles } from '@/utils/userPackage'

const props = defineProps<{
  users: PackageUser[]
  /** User id → name, for the parent column. */
  names: Map<number, string>
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

const emit = defineEmits<{
  retry: []
  edit: [user: PackageUser]
  remove: [user: PackageUser]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const totalPages = computed(() => Math.max(1, Math.ceil(props.users.length / pageSize.value)))
// Fewer rows than before (one was moved or removed): don't stay on a page that is gone.
watch(totalPages, (last) => {
  if (props.users.length && page.value > last) page.value = last
})
const visible = computed(() => props.users.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))

const { isDesktop } = useBreakpoint()
const parentName = (u: PackageUser) => (u.parent_id && u.parent_id !== 1 ? (props.names.get(u.parent_id) ?? `#${u.parent_id}`) : null)
const actionUser = ref<PackageUser | null>(null)
const actions: SheetAction[] = [
  { key: 'edit', label: 'Ubah Paket & Role', icon: 'line-pencil' },
  { key: 'remove', label: 'Hapus User', icon: 'line-trash', danger: true },
]
function runAction(key: string) {
  if (!actionUser.value) return
  if (key === 'edit') emit('edit', actionUser.value)
  else emit('remove', actionUser.value)
}

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const actionClass = 'flex size-8 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover'
const columnCount = 6
</script>

<template>
  <template v-if="!isDesktop">
    <CardList
      v-model:page="page"
      v-model:page-size="pageSize"
      :items="visible"
      :item-key="(u) => u.id"
      label="User dan paket"
      :total="users.length"
      :total-pages="totalPages"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="$emit('retry')"
    >
      <template #default="{ item: u }">
        <div class="flex items-start gap-3 py-3 pr-1 pl-4 text-sm" :class="parentName(u) && 'border-l-4 border-l-selected-bg'">
          <div class="min-w-0 flex-1">
            <p class="flex flex-wrap items-center gap-2">
              <span class="font-bold break-words text-ink-black">{{ u.name }}</span>
              <span v-if="u.package" class="rounded-full bg-selected-bg px-2 py-0.5 text-[11px] font-semibold text-selected-text">{{ u.package }}</span>
            </p>
            <p class="mt-0.5 text-xs break-all text-ink">{{ u.email }}</p>
            <p v-if="parentName(u)" class="mt-0.5 text-xs text-ink">Sub akun dari <span class="font-semibold text-ink-black">{{ parentName(u) }}</span></p>
            <p class="mt-2 flex flex-wrap gap-1">
              <span v-if="!parseSubRoles(u.sub_role).length" class="text-xs font-semibold text-warning-text">Sub role belum diatur</span>
              <span v-for="role in parseSubRoles(u.sub_role)" :key="role" class="rounded-md bg-surface-muted px-1.5 py-0.5 text-xs font-medium text-ink">
                {{ role }}
              </span>
            </p>
            <p v-if="u.subscription_end_date" class="mt-2 text-xs text-ink">
              Langganan s/d <span class="font-semibold text-ink-black">{{ u.subscription_end_date.slice(0, 10) }}</span>
              · {{ machineSubscriptionRemaining(u.subscription_end_date) }}
            </p>
          </div>
          <IconButton :label="`Aksi untuk ${u.name}`" aria-haspopup="dialog" class="size-11 shrink-0" @click="actionUser = u" />
        </div>
      </template>
    </CardList>
    <ActionSheet
      :open="actionUser !== null"
      :title="actionUser?.name ?? ''"
      :subtitle="actionUser?.email"
      :actions="actions"
      @close="actionUser = null"
      @select="runAction"
    />
  </template>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[1000px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">User</th>
            <th scope="col" :class="thClass">Parent</th>
            <th scope="col" :class="thClass">Paket</th>
            <th scope="col" :class="thClass">Sub Role</th>
            <th scope="col" :class="thClass">Subscription</th>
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
          <tr v-else-if="!users.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="u in visible"
            v-else
            :key="u.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="min-w-52">
              <span class="font-semibold text-ink-black">{{ u.name }}</span>
              <span class="block text-xs text-ink">{{ u.email }}</span>
            </td>
            <td :class="tdClass">{{ u.parent_id && u.parent_id !== 1 ? (names.get(u.parent_id) ?? `#${u.parent_id}`) : '-' }}</td>
            <td :class="tdClass">{{ u.package || '-' }}</td>
            <td :class="tdClass" class="min-w-48">
              <span v-if="!parseSubRoles(u.sub_role).length" class="font-semibold text-warning-text">Belum diatur</span>
              <span v-else class="flex flex-wrap gap-1">
                <span
                  v-for="role in parseSubRoles(u.sub_role)"
                  :key="role"
                  class="rounded-md bg-surface-muted px-1.5 py-0.5 text-xs font-medium text-ink"
                >
                  {{ role }}
                </span>
              </span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">
              {{ u.subscription_end_date?.slice(0, 10) ?? '-' }}
              <span v-if="u.subscription_end_date" class="block text-xs text-ink">
                {{ machineSubscriptionRemaining(u.subscription_end_date) }}
              </span>
            </td>
            <td :class="tdClass">
              <span class="flex justify-end gap-1">
                <button
                  type="button"
                  :class="actionClass"
                  class="text-ink hover:bg-surface-muted hover:text-action-hover"
                  :aria-label="`Ubah ${u.name}`"
                  @click="$emit('edit', u)"
                >
                  <AppIcon name="line-pencil" class="size-4" />
                </button>
                <button
                  type="button"
                  :class="actionClass"
                  class="text-critical-text hover:bg-critical-bg"
                  :aria-label="`Hapus ${u.name}`"
                  @click="$emit('remove', u)"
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
      :count="visible.length"
      :total="users.length"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
