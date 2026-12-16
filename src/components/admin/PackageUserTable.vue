<script setup lang="ts">
// Users with package, sub roles, parent and subscription end (v1 pages/user-package-management). v1 showed a
// parent/child tree; here sub accounts carry a Parent column. Paging is local.
import { computed, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import type { PackageUser } from '@/types/admin'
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

defineEmits<{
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

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const actionClass = 'flex size-8 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover'
const columnCount = 6
</script>

<template>
  <section class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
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
