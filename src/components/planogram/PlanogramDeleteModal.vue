<script setup lang="ts">
// Figma: 6.4-D-Menghapus Item di Planogram (1097:24930), paired with DeleteUserModal alert pattern.
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { PlanogramItem } from '@/types/planogram'

defineProps<{
  open: boolean
  item: PlanogramItem | null
  busy?: boolean
  error?: string | null
}>()

defineEmits<{
  close: []
  confirm: [item: PlanogramItem]
}>()
</script>

<template>
  <AppModal
    :open="open && !!item"
    title="Menghapus Item di Planogram?"
    width="w-[680px]"
    :busy="busy"
    @close="$emit('close')"
  >
    <div v-if="item" class="space-y-5 font-inter">
      <p class="text-sm text-ink-heading">
        Apakah kamu yakin menghapus <span class="font-semibold text-ink-strong">{{ item.product }}</span>
        (Slot {{ item.slot }}) dari planogram?
      </p>

      <!-- Warning Alert Box (Figma 1097:25339) -->
      <div class="space-y-1.5 rounded-xl border border-orange-200 bg-warning-soft p-4">
        <div class="flex items-center gap-2">
          <AppIcon name="release-alert" class="size-4 shrink-0 text-orange-500" />
          <h4 class="text-xs font-bold tracking-wide text-warning-strong uppercase">PERHATIAN!</h4>
        </div>
        <p class="text-xs leading-relaxed text-orange-950">
          Data yang dihapus tidak dapat dikembalikan lagi.
        </p>
      </div>

      <p v-if="error" role="alert" class="text-sm font-medium text-danger-strong">{{ error }}</p>

      <div class="sheet-footer flex items-center justify-end gap-3 border-t border-line-soft pt-4">
        <AppButton type="button" :disabled="busy" @click="$emit('close')">
          Batalkan
        </AppButton>
        <AppButton
          type="button"
          variant="danger"
          :disabled="busy"
          data-autofocus
          @click="$emit('confirm', item)"
        >
          {{ busy ? 'Menghapus…' : 'Hapus Item' }}
        </AppButton>
      </div>
    </div>
  </AppModal>
</template>
