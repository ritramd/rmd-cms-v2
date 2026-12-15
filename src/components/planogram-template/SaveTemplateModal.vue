<script setup lang="ts">
// Saves a machine's planogram as a template (v1 "Simpan sebagai Template" on the planogram page). Not in Figma.
// Mount it only while open.
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fieldLabelClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import { ApiError } from '@/services/api'
import { createTemplateFromMachine } from '@/services/planogramTemplate'
import type { PlanogramTemplate } from '@/types/planogramTemplate'

const props = defineProps<{
  machine: string
  /** The machine's client, who gets the template. */
  clientId: number | null
  slotCount: number
}>()

defineEmits<{ close: [] }>()

const name = ref('')
const busy = ref(false)
const error = ref<string | null>(null)
const saved = ref<PlanogramTemplate | null>(null)

async function save() {
  if (busy.value) return
  const trimmed = name.value.trim()
  if (!trimmed) {
    error.value = 'Nama template wajib diisi.'
    return
  }
  busy.value = true
  error.value = null
  try {
    saved.value = await createTemplateFromMachine(props.machine, trimmed)
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Gagal menyimpan template.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppModal open title="Simpan sebagai Template" width="w-[520px]" :busy="busy" @close="$emit('close')">
    <div v-if="saved" class="flex flex-col gap-5 font-inter text-sm text-ink">
      <p role="status" class="break-words">
        Template “{{ saved.name }}” tersimpan dan bisa diterapkan ke mesin lain milik client ini.
      </p>
      <div class="sheet-footer flex items-center justify-end gap-3 border-t border-line pt-4">
        <AppButton @click="$emit('close')">Tutup</AppButton>
        <RouterLink
          :to="{
            name: 'draft-planogram-editor',
            params: { id: saved.id },
            query: clientId ? { clientId } : {},
          }"
          class="inline-flex items-center rounded-xl bg-action px-4 py-[11px] text-sm font-bold whitespace-nowrap text-white shadow-primary transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
        >
          Buka Template
        </RouterLink>
      </div>
    </div>
    <form v-else class="flex flex-col gap-5 font-inter text-sm text-ink" novalidate @submit.prevent="save">
      <p>
        {{ slotCount }} slot dari {{ machine }} disimpan: nomor slot, produk, kapasitas, dan harga promo. Stok tidak ikut.
      </p>
      <div class="flex flex-col gap-2">
        <label for="save-template-name" :class="fieldLabelClass">Nama Template</label>
        <input
          id="save-template-name"
          v-model="name"
          type="text"
          maxlength="100"
          autocomplete="off"
          placeholder="Contoh: Lobi kantor"
          :disabled="busy"
          :aria-invalid="Boolean(error)"
          aria-describedby="save-template-error"
          class="h-11 w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
        <p v-if="error" id="save-template-error" role="alert" class="text-critical-text">{{ error }}</p>
      </div>
      <div class="sheet-footer flex justify-end gap-3 border-t border-line pt-4">
        <AppButton :disabled="busy" @click="$emit('close')">Batal</AppButton>
        <AppButton type="submit" variant="primary" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan' }}</AppButton>
      </div>
    </form>
  </AppModal>
</template>
