<script setup lang="ts">
// Figma: Row in User Management Table (1097:28300)
// Mirrored from rmd-cms v1 (pages/users/index.vue).
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import { userRoleStyle } from '@/components/users/roleStyles'
import type { UserAndVending } from '@/types/user'
import { formatIndonesianDateTime } from '@/utils/format'

defineProps<{
  user: UserAndVending
  index: number
}>()

defineEmits<{
  edit: [user: UserAndVending]
  delete: [user: UserAndVending]
  showVendings: [user: UserAndVending]
  setReadOnly: [readOnly: boolean]
}>()
</script>

<template>
  <tr class="group border-b border-line transition-colors hover:bg-surface-muted/40 font-inter text-sm">
    <!-- No -->
    <td class="px-4 py-3.5 text-ink">
      {{ index + 1 }}
    </td>

    <!-- Name -->
    <td class="px-4 py-3.5">
      <div class="font-semibold text-ink truncate max-w-[160px]" :title="user.userName">
        {{ user.userName }}
      </div>
    </td>

    <!-- Email -->
    <td class="px-4 py-3.5">
      <div class="text-ink truncate max-w-[220px]" :title="user.email">
        {{ user.email }}
      </div>
    </td>

    <!-- Role -->
    <td class="px-4 py-3.5 text-ink whitespace-nowrap">
      <span
        class="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium"
        :class="userRoleStyle(user.roleName)"
      >
        {{ user.roleName || '-' }}
      </span>
    </td>

    <!-- Akses (v1): the switch only asks; it moves once the change is saved -->
    <td class="px-4 py-3.5 whitespace-nowrap">
      <span class="inline-flex items-center gap-2">
        <AppSwitch
          :model-value="!!user.readOnly"
          :label="`Read-only ${user.userName || user.email}`"
          @update:model-value="$emit('setReadOnly', $event)"
        />
        <span class="text-xs" :class="user.readOnly ? 'font-semibold text-ink-black' : 'text-ink'">
          {{ user.readOnly ? 'Read-only' : 'Penuh' }}
        </span>
      </span>
    </td>

    <!-- Assigned Machine -->
    <td class="px-4 py-3.5 text-ink whitespace-nowrap">
      <button
        v-if="user.totalCount > 0"
        type="button"
        title="Lihat daftar mesin"
        class="inline-flex cursor-pointer items-center justify-center rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-semibold text-action-hover transition-colors hover:bg-action-hover hover:text-white focus-visible:outline-2 focus-visible:outline-action-hover"
        @click="$emit('showVendings', user)"
      >
        {{ user.totalCount }} Mesin
      </button>
      <span v-else class="text-ink">0</span>
    </td>

    <!-- Last Update -->
    <td class="px-4 py-3.5 text-ink whitespace-nowrap">
      <span class="text-xs">{{ formatIndonesianDateTime(user.lastUpdate) }}</span>
    </td>

    <!-- Action Buttons (Sticky Right to guarantee visibility during horizontal scroll) -->
    <td
      class="sticky right-0 z-10 bg-surface group-hover:bg-surface-muted px-4 py-3.5 text-right shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.08)] border-l border-line/60"
    >
      <div class="inline-flex items-center justify-end gap-2">
        <button
          type="button"
          aria-label="Ubah User"
          title="Ubah User"
          class="flex size-9 items-center justify-center rounded-xl bg-surface-muted text-ink shadow-hairline transition-colors hover:bg-line hover:text-ink-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover cursor-pointer"
          @click="$emit('edit', user)"
        >
          <AppIcon name="line-pencil" class="size-4" />
        </button>
        <button
          type="button"
          aria-label="Hapus User"
          title="Hapus User"
          class="flex size-9 items-center justify-center rounded-xl bg-critical-accent text-white shadow-hairline transition-colors hover:bg-critical-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-critical-accent cursor-pointer"
          @click="$emit('delete', user)"
        >
          <AppIcon name="line-trash-active" class="size-4 text-white" />
        </button>
      </div>
    </td>
  </tr>
</template>
