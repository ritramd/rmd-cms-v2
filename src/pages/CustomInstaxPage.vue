<script setup lang="ts">
// Client Custom › Fujifilm Instax › Custom Instax (v1 pages/custom-instax/index.vue): turns the consent + OTP
// purchase limit on, picks the products it applies to with a limit each, and edits the on-machine texts.
// Not in Figma; cards and fields follow the VM Config page.
import { computed, ref } from 'vue'
import InstaxCopySection from '@/components/instax/InstaxCopySection.vue'
import InstaxGeneralFields from '@/components/instax/InstaxGeneralFields.vue'
import InstaxProductPicker from '@/components/instax/InstaxProductPicker.vue'
import InstaxRuleList from '@/components/instax/InstaxRuleList.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import { useReadOnly } from '@/composables/useReadOnly'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchInstaxConfig, fetchInstaxProducts, saveInstaxConfig } from '@/services/instax'
import type { InstaxConfig } from '@/types/instax'
import { INSTAX_COPY_SECTIONS, normalizeInstaxConfig } from '@/utils/instax'

const readOnly = useReadOnly()
const config = ref<InstaxConfig | null>(null)
const loading = ref(true)
const loadError = ref<string | null>(null)
const saving = ref(false)
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

async function loadConfig() {
  loading.value = true
  loadError.value = null
  try {
    config.value = normalizeInstaxConfig(await fetchInstaxConfig())
  } catch (err) {
    loadError.value = err instanceof ApiError ? err.message : 'Gagal memuat konfigurasi Custom Fujifilm.'
  } finally {
    loading.value = false
  }
}
void loadConfig()

const products = useAsyncData(fetchInstaxProducts, 'Gagal memuat produk Instax.')
/** v1 shows "display name — internal name" when they differ. */
const productNames = computed(
  () =>
    new Map(
      (products.data.value ?? []).map((p) => [
        p.id,
        p.name && p.display_name && p.name !== p.display_name
          ? `${p.display_name} — ${p.name}`
          : (p.display_name ?? p.name ?? `Produk #${p.id}`),
      ]),
    ),
)

function addProducts(ids: number[]) {
  if (!config.value) return
  const c = config.value
  const fresh = ids.filter((id) => !c.product_ids.includes(id))
  config.value = {
    ...c,
    product_ids: [...c.product_ids, ...fresh],
    product_rules: [
      ...c.product_rules,
      ...fresh.map((id) => ({ product_id: id, max_quantity: c.max_quantity, period_days: c.period_days })),
    ],
  }
}

function removeProduct(productId: number) {
  if (!config.value) return
  config.value = {
    ...config.value,
    product_ids: config.value.product_ids.filter((id) => id !== productId),
    product_rules: config.value.product_rules.filter((r) => r.product_id !== productId),
  }
}

// v1 form rules: these copy fields may not be empty.
const missingRequired = computed(() => {
  if (!config.value) return []
  const copy = config.value.copy
  return INSTAX_COPY_SECTIONS.flatMap((s) => s.fields).filter((f) => f.required && !copy[f.key].trim())
})

async function save() {
  if (!config.value) return
  if (missingRequired.value.length) {
    failure.value = `Lengkapi dulu: ${missingRequired.value.map((f) => f.label).join(', ')}.`
    return
  }
  saving.value = true
  try {
    await saveInstaxConfig(config.value)
    success.value = 'Konfigurasi Custom Fujifilm berhasil disimpan.'
  } catch (err) {
    failure.value = err instanceof ApiError ? err.message : 'Gagal menyimpan konfigurasi Custom Fujifilm.'
  } finally {
    saving.value = false
  }
}

const cardClass = 'rounded-2xl bg-surface p-4 md:p-8 shadow-card'
</script>

<template>
  <DashboardLayout
    title="Custom Fujifilm"
    subtitle="Batas pembelian dengan persetujuan PDP dan verifikasi OTP untuk produk Instax."
  >
    <div v-if="loading" :class="cardClass" class="flex flex-col gap-4" aria-busy="true">
      <div v-for="n in 4" :key="n" class="h-11 animate-pulse rounded-xl bg-surface-muted" />
    </div>
    <div v-else-if="loadError || !config" :class="cardClass" class="flex flex-col items-center gap-3">
      <p class="text-sm font-medium text-danger-strong">{{ loadError }}</p>
      <AppButton variant="primary" @click="loadConfig">Coba Lagi</AppButton>
    </div>

    <form v-else @submit.prevent="save">
      <!-- A fieldset, so one attribute makes every field below look-only. -->
      <fieldset :disabled="readOnly" class="flex min-w-0 flex-col gap-6">
        <div :class="cardClass">
          <InstaxGeneralFields data-tour="page-content" v-model="config" />
        </div>

        <section :class="cardClass" class="flex flex-col gap-4">
          <div>
            <h2 class="text-base font-bold text-ink-strong">Produk yang Membutuhkan PDP / OTP</h2>
            <p class="mt-1 text-sm text-ink-muted">
              Produk baru memakai batas default di atas; ubah batas tiap produk di daftar aturan.
            </p>
          </div>
          <InstaxProductPicker
            data-tour="instax-products"
            :products="products.data.value ?? []"
            :exclude-ids="config.product_ids"
            :loading="products.loading.value"
            :error="products.error.value"
            @add="addProducts"
            @retry="products.reload"
          />
          <InstaxRuleList
            v-if="config.product_rules.length"
            v-model="config.product_rules"
            :names="productNames"
            @remove="removeProduct"
          />
        </section>

        <div v-for="section in INSTAX_COPY_SECTIONS" :key="section.title" :class="cardClass">
          <InstaxCopySection v-model="config.copy" :title="section.title" :fields="section.fields" />
        </div>

        <div v-if="!readOnly" class="flex justify-end">
          <AppButton data-tour="page-action" variant="primary" type="submit" :disabled="saving">
            {{ saving ? 'Menyimpan…' : 'Simpan Konfigurasi' }}
          </AppButton>
        </div>
      </fieldset>
    </form>

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
