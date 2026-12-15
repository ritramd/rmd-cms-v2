<script setup lang="ts">
// Figma mobile: Manage User (1097:73037) and the sheet behind ⋮ (1097:73564).
import { computed, ref } from 'vue'
import UserAvatar from '@/components/layout/UserAvatar.vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { userRoleStyle } from '@/components/users/roleStyles'
import type { SheetAction } from '@/types/ui'
import type { UserAndVending } from '@/types/user'

defineProps<{
  users: UserAndVending[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

const emit = defineEmits<{
  retry: []
  edit: [user: UserAndVending]
  delete: [user: UserAndVending]
  showVendings: [user: UserAndVending]
  setReadOnly: [user: UserAndVending, readOnly: boolean]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const displayName = (user: UserAndVending) => user.userName?.trim() || user.email || 'Tanpa nama'

const actionUser = ref<UserAndVending | null>(null)
const actions = computed<SheetAction[]>(() => [
  { key: 'edit', label: 'Ubah User', icon: 'line-pencil' },
  ...(actionUser.value?.totalCount ? ([{ key: 'machines', label: 'Lihat Mesin', icon: 'devices' }] satisfies SheetAction[]) : []),
  actionUser.value?.readOnly
    ? { key: 'access', label: 'Beri Akses Penuh', icon: 'manage-accounts' }
    : { key: 'access', label: 'Jadikan Read-only', icon: 'eye' },
  { key: 'delete', label: 'Hapus User', icon: 'line-trash', danger: true },
])

function runAction(key: string) {
  const user = actionUser.value
  if (!user) return
  if (key === 'edit') emit('edit', user)
  else if (key === 'machines') emit('showVendings', user)
  else if (key === 'access') emit('setReadOnly', user, !user.readOnly)
  else emit('delete', user)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-primary-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !users.length" class="divide-y divide-line-soft rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 5" :key="i" class="p-4"><div class="h-11 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!users.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      {{ emptyText }}
    </p>
    <template v-else>
      <ul aria-label="User" class="divide-y divide-line-soft overflow-clip rounded-2xl bg-surface shadow-card" :aria-busy="loading">
        <li v-for="user in users" :key="user.userId" class="flex items-center gap-3 py-3 pr-1 pl-4">
          <UserAvatar :name="displayName(user)" shape="round" aria-hidden="true" />
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-2">
              <span class="truncate text-sm font-bold text-ink-strong">{{ displayName(user) }}</span>
              <span class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="userRoleStyle(user.roleName)">
                {{ user.roleName || '-' }}
              </span>
            </p>
            <p class="mt-0.5 text-xs text-ink-muted">{{ user.totalCount }} mesin{{ user.readOnly ? ' · Read-only' : '' }}</p>
          </div>
          <!-- Off while reloading: the form would fill from the old data, and saving it would undo the last save. -->
          <IconButton
            :disabled="loading"
            :label="`Aksi untuk ${displayName(user)}`"
            aria-haspopup="dialog"
            class="size-11 shrink-0"
            @click="actionUser = user"
          />
        </li>
      </ul>
      <EntriesMore
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="users.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>

    <ActionSheet
      :open="actionUser !== null"
      :title="actionUser ? displayName(actionUser) : ''"
      :subtitle="actionUser?.email"
      :actions="actions"
      @close="actionUser = null"
      @select="runAction"
    />
  </div>
</template>
