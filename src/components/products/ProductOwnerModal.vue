<script setup lang="ts">
// "Update Product Owner" (v1 pages/product/owner-management dialog): owner client, price and SKU.
import { ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { ProductOwnerPayload, ProductRecord } from '@/types/product'
import type { ClientOption } from '@/types/user'

const props = defineProps<{
  product: ProductRecord | null
  clients: ClientOption[]
  submitting?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: ProductOwnerPayload]
}>()

const ownership = ref('')
const price = ref<number | null>(null)
const sku = ref('')
const tried = ref(false)

watch(
  () => props.product,
  (p) => {
    if (!p) return
    ownership.value = p.ownership == null ? '' : String(p.ownership)
    price.value = p.price === null || p.price === '' ? null : Number(p.price)
    sku.value = p.sku ?? ''
    tried.value = false
  },
  { immediate: true },
)

function submit() {
  tried.value = true
  // PUT /products/client refuses an empty owner or a zero price ("New ownership is required").
  if (!props.product || !ownership.value || !price.value || price.value < 0 || !sku.value.trim()) return
  emit('submit', {
    id: props.product.id,
    price: price.value,
    sku: sku.value.trim(),
    ownership: ownership.value,
  })
}

const input = (invalid = false) => [fieldClass, fieldStateClass(tried.value && invalid), 'h-10 text-sm']
</script>

<template>
  <AppModal
    :open="product !== null"
    :title="`Owner ${product?.display_name ?? product?.name ?? ''}`"
    :busy="submitting"
    width="w-[500px]"
    @close="emit('close')"
  >
    <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Owner *</span>
        <AppSelect v-model="ownership" :class="input(!ownership)">
          <option value="" disabled>Pilih owner</option>
          <option v-for="c in clients" :key="c.id" :value="String(c.id)">{{ c.name }} ({{ c.email }})</option>
        </AppSelect>
        <span v-if="tried && !ownership" class="text-xs text-danger-strong">Pilih owner produk ini.</span>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Harga *</span>
        <input v-model.number="price" type="number" min="1" :class="input(!price || price < 0)" />
        <span v-if="tried && (!price || price < 0)" class="text-xs text-danger-strong">Harga harus lebih dari 0.</span>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">SKU *</span>
        <input v-model="sku" type="text" :class="input(!sku.trim())" />
      </label>

      <p v-if="error" role="alert" class="text-sm text-danger-strong">{{ error }}</p>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
